// POST /decide logic: engine -> real HBAR move -> HCS commitment -> stored decision.
import { randomUUID } from "node:crypto";
import type { AgentDecision, AgentEngine, DecisionContext, DecisionRequest, TxRef } from "../../shared/types.ts";
import { clientFor, requireEnv } from "../hedera/client.ts";
import { makeCommitment, submitCommitment } from "../hedera/hcs.ts";
import { swapHbarForUsdc } from "../hedera/saucerswap.ts";
import { transferHbar } from "../hedera/transfer.ts";
import { categoryOf, promptHash } from "../agents/index.ts";
import { inrToHbar, loadRules, rulesHash } from "./config.ts";
import { addDecision, addOpening, decisionsFor } from "./store.ts";

let userClient: ReturnType<typeof clientFor>;
let saveClient: ReturnType<typeof clientFor>;
const clients = () => {
  userClient ??= clientFor("USER");
  saveClient ??= clientFor("SAVE_AGENT");
  return { userClient, saveClient };
};

const WEEK_MS = 7 * 24 * 3600 * 1000;

// Counted from the local store. TRADE market data (priceChangePct, volatility) comes with the Uniswap work (#16).
export function buildContext(ensName: string, now = new Date()): DecisionContext {
  const mine = decisionsFor(ensName);
  const rules = loadRules(ensName);
  const sameMonth = (iso: string) => {
    const d = new Date(iso);
    return d.getUTCFullYear() === now.getUTCFullYear() && d.getUTCMonth() === now.getUTCMonth();
  };
  const spentThisMonth = mine
    .filter((d) => d.decision.decision === "ALLOW" && sameMonth(d.decision.createdAt))
    .reduce((s, d) => s + d.amountInr, 0);
  const saved = mine.filter((d) => d.decision.decision === "BLOCK_AND_SAVE").reduce((s, d) => s + d.amountInr, 0);
  const thisWeek = mine.filter((d) => now.getTime() - new Date(d.decision.createdAt).getTime() < WEEK_MS);
  const categoryCountsThisWeek: Record<string, number> = {};
  for (const d of thisWeek) if (d.kind === "PURCHASE" && d.category) categoryCountsThisWeek[d.category] = (categoryCountsThisWeek[d.category] ?? 0) + 1;
  return {
    budgetLeftInr: Math.max(0, rules.monthlyBudget - spentThisMonth),
    goalProgressInr: saved,
    recentDecisions: mine.slice(0, 5).map((d) => d.decision),
    tradesThisWeek: thisWeek.filter((d) => d.kind === "TRADE").length,
    categoryCountsThisWeek,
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
      promptHash: promptHash(),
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
    promptHash: promptHash(),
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
  addDecision({ ensName: req.userEnsName, amountInr: req.amount, kind: req.kind, category: categoryOf(req), decision: result });
  return result;
}
