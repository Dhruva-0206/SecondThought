// POST /decide logic: engine -> real HBAR move -> HCS commitment -> stored decision.
import { randomUUID } from "node:crypto";
import type { AgentDecision, AgentEngine, DecisionContext, DecisionRequest, MarketSnapshot, SwapInfo, TxRef, UserRules } from "../../shared/types.ts";
import { clientFor, requireEnv } from "../hedera/client.ts";
import { makeCommitment, submitCommitment } from "../hedera/hcs.ts";
import { swapHbarForUsdc } from "../hedera/saucerswap.ts";
import { transferHbar } from "../hedera/transfer.ts";
import { categoryOf, promptHash } from "../agents/index.ts";
import { inrToHbar, loadRules, rulesHash } from "./config.ts";
import { UnknownEnsUser, loadUserRules } from "../ens/read.ts";
import { isDemoCalm, isDemoUser } from "./demo.ts";
import { getMarket, signalToken } from "../uniswap/market.ts";
import { canSwap, inrToEth, swapEthForToken } from "../uniswap/swap.ts";
import { addDecision, addOpening, decisionsFor } from "./store.ts";
import { notifyFriend } from "../telegram/client.ts";
import { ensureUserFunds } from "../hedera/funds.ts";
import { scheduleScore } from "./score.ts";

let userClient: ReturnType<typeof clientFor>;
let saveClient: ReturnType<typeof clientFor>;
export const clients = () => {
  userClient ??= clientFor("USER");
  saveClient ??= clientFor("SAVE_AGENT");
  return { userClient, saveClient };
};

const WEEK_MS = 7 * 24 * 3600 * 1000;

// Counted from the local store. TRADE market data (priceChangePct, volatility) comes with the Uniswap work (#16).
export function buildContext(ensName: string, rules: UserRules, now = new Date()): DecisionContext {
  const mine = decisionsFor(ensName);
  // The demo account is shared by every visitor: its weekly and monthly counts start clean, so each visit gets the same demo.
  const counted = isDemoUser(ensName) ? [] : mine;
  const sameMonth = (iso: string) => {
    const d = new Date(iso);
    return d.getUTCFullYear() === now.getUTCFullYear() && d.getUTCMonth() === now.getUTCMonth();
  };
  const spentThisMonth = counted
    .filter((d) => d.decision.decision === "ALLOW" && sameMonth(d.decision.createdAt))
    .reduce((s, d) => s + d.amountInr, 0);
  const saved = mine.filter((d) => d.decision.decision === "BLOCK_AND_SAVE").reduce((s, d) => s + d.amountInr, 0);
  const thisWeek = counted.filter((d) => now.getTime() - new Date(d.decision.createdAt).getTime() < WEEK_MS);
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
  // Rules come from the user's ENS text records. rulesVerified = they hash to the rulesHash record.
  // If the ENS read itself fails (RPC down) the demo keeps working on the local config, flagged as unverified.
  let rules: UserRules;
  let rulesVerified: boolean;
  try {
    ({ rules, rulesVerified } = await loadUserRules(req.userEnsName));
  } catch (e) {
    if (e instanceof UnknownEnsUser) throw e;
    console.error(`ENS read failed, using local demo rules (rulesVerified=false): ${(e as Error).message.split(/\r?\n/)[0]}`);
    rules = loadRules(req.userEnsName);
    rulesVerified = false;
  }
  console.log(`rules for ${req.userEnsName} from ${rulesVerified ? "ENS (verified against rulesHash)" : "ENS/local (NOT verified)"}`);
  const amountHbar = inrToHbar(req.amount);
  // TRADE: real market data from a Uniswap v3 mainnet pool is the "chasing the price" signal.
  let market: MarketSnapshot | undefined;
  const ctx = buildContext(req.userEnsName, rules);
  if (req.kind === "TRADE") {
    const token = signalToken(req.tokenIn, req.tokenOut);
    const calm = isDemoCalm(req);
    market = token ? await getMarket(token, { demo: req.demoFomo, calm }) : undefined;
    if (calm) ctx.tradesThisWeek = 0;
    if (market) {
      ctx.priceChangePct = market.priceChangePct2h;
      ctx.volatility = market.volatility;
    }
  }
  const verdict = await engine.decide(req, rules, ctx);
  const { userClient, saveClient } = clients();
  const txs: TxRef[] = [];
  let usdcOut: number | undefined;
  let swap: SwapInfo | undefined;

  // Server owns the money moves. The engine only decides.
  if (verdict.decision === "ALLOW" && req.kind === "TRADE") {
    // Real Uniswap v3 swap on Sepolia. A failed swap is reported in the response, never thrown.
    if (canSwap(req.tokenIn, req.tokenOut)) {
      const r = await swapEthForToken(req.tokenOut!, inrToEth(req.amount));
      txs.push(...r.txs);
      swap = r.info;
    } else {
      swap = { tokenIn: req.tokenIn ?? "?", tokenOut: req.tokenOut ?? "?", amountInEth: 0, quoteOut: 0, minOut: 0, error: "no Sepolia pool for this pair (swaps run ETH to USDC, UNI, LINK or DAI)" };
    }
  } else if (verdict.decision === "ALLOW") {
    await ensureUserFunds();
    // The operator account stands in for the merchant.
    txs.push(await transferHbar(userClient, requireEnv("HEDERA_USER_ID"), requireEnv("HEDERA_OPERATOR_ID"), amountHbar, "PAYMENT"));
  } else if (verdict.decision === "BLOCK_AND_SAVE") {
    // Real SaucerSwap V2 swap HBAR -> USDC into SAVINGS. The demo must never break:
    // if the swap fails, fall back to a plain USER -> SAVINGS transfer.
    await ensureUserFunds();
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
    amountInr: req.amount,
    item: req.item,
    market,
    swap,
    amountHbar,
    usdcOut,
    txs,
    hcsSequence: hcs.sequence,
    approval: verdict.decision === "NEEDS_APPROVAL" ? "PENDING" : undefined,
    rulesVerified,
    createdAt,
  };
  addDecision({ ensName: req.userEnsName, amountInr: req.amount, kind: req.kind, category: categoryOf(req), tokenIn: req.tokenIn, tokenOut: req.tokenOut, decision: result });
  notifyFriend(req.userEnsName, result);
  scheduleScore(req.userEnsName);
  return result;
}
