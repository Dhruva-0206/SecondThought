// POST /decide logic: engine -> real HBAR move -> HCS commitment -> stored decision.
import { randomUUID } from "node:crypto";
import type { AgentDecision, AgentEngine, DecisionContext, DecisionRequest, TxRef } from "../../shared/types.ts";
import { clientFor, requireEnv } from "../hedera/client.ts";
import { makeCommitment, submitCommitment } from "../hedera/hcs.ts";
import { swapHbarForUsdc } from "../hedera/saucerswap.ts";
import { transferHbar } from "../hedera/transfer.ts";
import { inrToHbar, loadRules, rulesHash, sha256 } from "./config.ts";
import { addDecision, addOpening, decisionsFor } from "./store.ts";

export const PROMPT_HASH = sha256("placeholder-engine-v0"); // TODO: real prompt hash (issue #15)

let userClient: ReturnType<typeof clientFor>;
let saveClient: ReturnType<typeof clientFor>;
const clients = () => {
  userClient ??= clientFor("USER");
  saveClient ??= clientFor("SAVE_AGENT");
  return { userClient, saveClient };
};

export function buildContext(ensName: string): DecisionContext {
  const mine = decisionsFor(ensName);
  const spent = mine.filter((d) => d.decision.decision === "ALLOW").reduce((s, d) => s + d.amountInr, 0);
  const saved = mine.filter((d) => d.decision.decision === "BLOCK_AND_SAVE").reduce((s, d) => s + d.amountInr, 0);
  const rules = loadRules(ensName);
  return {
    budgetLeftInr: Math.max(0, rules.monthlyBudget - spent),
    goalProgressInr: saved,
    recentDecisions: mine.slice(0, 5).map((d) => d.decision),
  };
}

export async function decide(engine: AgentEngine, req: DecisionRequest): Promise<AgentDecision> {
  const rules = loadRules(req.userEnsName);
  const amountHbar = inrToHbar(req.amount);
  const verdict = await engine.decide(req, rules, buildContext(req.userEnsName));
  const { userClient, saveClient } = clients();
  const txs: TxRef[] = [];
  let usdcOut: number | undefined;

  // Server owns the money moves. The engine only decides.
  if (verdict.decision === "ALLOW") {
    // The operator account stands in for the merchant.
    txs.push(await transferHbar(userClient, requireEnv("HEDERA_USER_ID"), requireEnv("HEDERA_OPERATOR_ID"), amountHbar, "PAYMENT"));
  } else if (verdict.decision === "BLOCK_AND_SAVE") {
    // Real SaucerSwap V2 swap HBAR -> USDC into SAVINGS. The demo must never break:
    // if the swap fails, fall back to a plain USER -> SAVINGS transfer.
    try {
      const swap = await swapHbarForUsdc(userClient, amountHbar);
      console.log(`swap ok: quote ${swap.quoteUsdc} USDC, got ${swap.actualUsdc ?? "?"} USDC`);
      txs.push(swap.tx);
      usdcOut = swap.actualUsdc;
    } catch (e) {
      console.error(`swap failed, falling back to plain transfer: ${(e as Error).message.slice(0, 300)}`);
      txs.push(await transferHbar(userClient, requireEnv("HEDERA_USER_ID"), requireEnv("HEDERA_SAVINGS_ID"), amountHbar, "SAVINGS"));
    }
  }

  const requestId = randomUUID();
  const createdAt = new Date().toISOString();
  const commitment = makeCommitment(
    {
      requestId,
      decision: verdict.decision,
      amountInr: req.amount,
      rulesHash: rulesHash(rules),
      promptHash: PROMPT_HASH,
      timestamp: createdAt,
    },
    requireEnv("HEDERA_COMMIT_SALT"),
  );
  const topicId = requireEnv("HEDERA_TOPIC_ID");
  const hcs = await submitCommitment(saveClient, topicId, commitment);
  // Private opening so each hash can later be shown to match a real decision (no salt, item or merchant).
  addOpening({
    requestId,
    decision: verdict.decision,
    amountInr: req.amount,
    rulesHash: rulesHash(rules),
    promptHash: PROMPT_HASH,
    timestamp: createdAt,
    topicId,
    hcsSequence: hcs.sequence,
    hcsUrl: hcs.tx.url,
  });
  txs.push(hcs.tx);

  const result: AgentDecision = {
    requestId,
    ...verdict,
    amountHbar,
    usdcOut,
    txs,
    hcsSequence: hcs.sequence,
    approval: verdict.decision === "NEEDS_APPROVAL" ? "PENDING" : undefined,
    createdAt,
  };
  addDecision({ ensName: req.userEnsName, amountInr: req.amount, decision: result });
  return result;
}
