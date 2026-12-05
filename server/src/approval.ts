// Execute on approval. The friend answers on ENS; the first time the server sees APPROVED it pays (PURCHASE) or swaps (TRADE)
// exactly once, posts a final HCS commitment and stores the outcome. REFUSED: nothing moves.
import type { ApprovalOutcome, ApprovalResponse, ApprovalState, TxRef } from "../../shared/types.ts";
import { MAX_HBAR, requireEnv } from "../hedera/client.ts";
import { makeCommitment, submitCommitment } from "../hedera/hcs.ts";
import { transferHbar } from "../hedera/transfer.ts";
import { ensureUserFunds } from "../hedera/funds.ts";
import { configRulesHash } from "./config.ts";
import { promptHash } from "../agents/index.ts";
import { readApproval } from "../ens/read.ts";
import { canSwap, inrToEth, swapEthForToken } from "../uniswap/swap.ts";
import { clients } from "./decide.ts";
import { scheduleScore } from "./score.ts";
import { updateFriendMessage } from "../telegram/client.ts";
import { inrToHbar } from "./config.ts";
import { addOpening, decisionById, decisionsFor, getOpening, patchDecision, type StoredDecision } from "./store.ts";

const inflight = new Map<string, Promise<ApprovalOutcome>>();

async function execute(d: StoredDecision): Promise<ApprovalOutcome> {
  const id = d.decision.requestId;
  const txs: TxRef[] = [];
  let outcome: ApprovalOutcome;
  let swap = d.decision.swap;

  if (d.kind === "PURCHASE") {
    // Demo cap: one payment never exceeds MAX_HBAR (20). Above that we pay the capped amount and say so.
    const full = inrToHbar(d.amountInr);
    const pay = Math.min(full, MAX_HBAR);
    const capped = full > pay;
    const { userClient } = clients();
    await ensureUserFunds();
    txs.push(await transferHbar(userClient, requireEnv("HEDERA_USER_ID"), requireEnv("HEDERA_OPERATOR_ID"), pay, "PAYMENT"));
    outcome = {
      result: "EXECUTED", txs, amountHbar: pay,
      ...(capped ? { capped: true, note: `Demo cap: paid ${pay} HBAR of the full ${full} HBAR (the cap is ${MAX_HBAR} HBAR per payment).` } : {}),
    };
  } else {
    if (!canSwap(d.tokenIn ?? "ETH", d.tokenOut)) {
      return { result: "FAILED", txs, note: "This trade cannot be swapped (no Sepolia pool for the pair)." };
    }
    const r = await swapEthForToken(d.tokenOut!, inrToEth(d.amountInr));
    swap = r.info;
    if (r.info.error) return { result: "FAILED", txs, note: `Swap failed: ${r.info.error}` };
    txs.push(...r.txs);
    outcome = {
      result: "EXECUTED", txs,
      ...(r.info.capped ? { capped: true, note: `Demo cap: swapped ${r.info.amountInEth} ETH (the cap is 0.005 ETH per swap).` } : {}),
    };
  }

  // Final-outcome commitment. Same shape as every other one, under the id "<requestId>:approved" (checked by /verify).
  const opening = getOpening(id);
  const finalId = `${id}:approved`;
  const timestamp = new Date().toISOString();
  const rulesH = opening?.rulesHash ?? configRulesHash();
  const promptH = opening?.promptHash ?? promptHash();
  const topicId = requireEnv("HEDERA_TOPIC_ID");
  try {
    const hcs = await submitCommitment(
      clients().saveClient, topicId,
      makeCommitment({ requestId: finalId, decision: "ALLOW", amountInr: d.amountInr, rulesHash: rulesH, promptHash: promptH, timestamp }, requireEnv("HEDERA_COMMIT_SALT")),
    );
    addOpening({ requestId: finalId, decision: "ALLOW", amountInr: d.amountInr, rulesHash: rulesH, promptHash: promptH, timestamp, topicId, hcsSequence: hcs.sequence, hcsUrl: hcs.tx.url });
    outcome.txs.push(hcs.tx);
    outcome.finalHcsSequence = hcs.sequence;
  } catch (e) {
    // The money already moved; do not lose the outcome because the log write failed.
    console.error(`final HCS commitment failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
    outcome.note = [outcome.note, "The final HCS commitment could not be written."].filter(Boolean).join(" ");
  }

  patchDecision(id, (s) => {
    s.decision.approval = "APPROVED";
    s.decision.outcome = outcome;
    if (swap) s.decision.swap = swap;
    s.executing = false;
  });
  return outcome;
}

// Reads the friend's ENS answer and, the first time it is APPROVED or REFUSED, acts on it. Safe to call repeatedly.
export async function resolveApproval(requestId: string, knownState?: ApprovalState): Promise<ApprovalResponse | undefined> {
  const d = decisionById(requestId);
  if (!d) return undefined;
  const state = knownState ?? (await readApproval(d.ensName, requestId));
  if (d.decision.outcome) return { state, outcome: d.decision.outcome };
  if (d.decision.decision !== "NEEDS_APPROVAL" || state === "PENDING") return { state };

  if (state === "REFUSED") {
    const outcome: ApprovalOutcome = { result: "REFUSED", txs: [], note: "Your friend refused. Nothing moved." };
    patchDecision(requestId, (s) => { s.decision.approval = "REFUSED"; s.decision.outcome = outcome; });
    void updateFriendMessage(requestId);
    scheduleScore(d.ensName);
    return { state, outcome };
  }

  // APPROVED: one execution per requestId, even with concurrent polls.
  let p = inflight.get(requestId);
  if (!p) {
    if (d.executing) {
      return { state, outcome: { result: "FAILED", txs: [], note: "An earlier execution was interrupted. Check the chain before retrying." } };
    }
    patchDecision(requestId, (s) => { s.executing = true; });
    p = execute(d)
      .catch((e): ApprovalOutcome => {
        console.error(`execute on approval failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
        return { result: "FAILED", txs: [], note: `Could not execute: ${(e as Error).message.split(/\r?\n/)[0].slice(0, 160)}` };
      })
      .then((o) => {
        // A failure before anything moved can be retried on the next poll.
        if (o.result === "FAILED") patchDecision(requestId, (s) => { s.executing = false; });
        else { void updateFriendMessage(requestId); scheduleScore(d.ensName); }
        return o;
      })
      .finally(() => { inflight.delete(requestId); });
    inflight.set(requestId, p);
  }
  return { state, outcome: await p };
}

// Called by /history so the list is never stale: resolve every unanswered request of this user.
export async function resolveAllFor(ensName: string): Promise<void> {
  const pending = decisionsFor(ensName).filter((d) => d.decision.decision === "NEEDS_APPROVAL" && !d.decision.outcome);
  const states = await Promise.all(pending.map((d) => readApproval(ensName, d.decision.requestId).catch(() => "PENDING" as ApprovalState)));
  for (let i = 0; i < pending.length; i++) {
    if (states[i] !== "PENDING") await resolveApproval(pending[i].decision.requestId, states[i]).catch(() => undefined);
  }
}
