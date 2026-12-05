// Template text, used when there is no LLM key, the call fails, or it takes over 8 s.
import type { Decision, DecisionRequest, UserRules } from "../../shared/types.ts";
import type { Flag } from "./rules.ts";

export interface Facts {
  request: Pick<DecisionRequest, "kind" | "amount" | "item" | "merchant" | "tokenIn" | "tokenOut">;
  persona: { name: string; salaryInr: number; age: number };
  limits: { perPurchaseLimitInr: number; monthlyBudgetInr: number; goalName: string; goalAmountInr: number; friend: string };
  budgetLeftInr: number;
  goalProgressInr: number;
  flags: Flag[];
  baseline: Decision;
  futureValueInr: number; // the amount grown at 12% a year until the user is 60 (Future You quotes it)
  // TRADE only: real Uniswap v3 pool data (mainnet). Use these numbers in the debate.
  market?: { token: string; priceChangePct2h: number; volatilityAnnualised?: number; windowHours: number };
}

export const FLAG_TEXT: Record<Flag, string> = {
  OVER_LIMIT: "it is above your per-purchase limit",
  IMPULSE_KEYWORD: "it looks like an impulse buy",
  IMPULSE_CATEGORY: "this is a category you tend to overspend on",
  LATE_NIGHT: "it is late at night",
  LOW_BUDGET: "it would leave you under 20% of your monthly budget",
  REPEAT_CATEGORY: "you have bought in this category 3+ times this week",
  PRICE_SPIKE: "the price just jumped, so you would be chasing it",
  HIGH_VOLATILITY: "the price is very volatile",
  TOO_MANY_TRADES: "you already traded more than 3 times this week",
};

const what = (r: Facts["request"]) =>
  r.kind === "TRADE" ? `swapping ${r.tokenIn} to ${r.tokenOut}` : (r.item ?? r.merchant ?? "this");

// With market data, the price flags quote the real numbers.
const flagText = (f: Facts, flag: Flag): string => {
  const m = f.market;
  if (m && flag === "PRICE_SPIKE") return `${m.token} is up ${m.priceChangePct2h}% in ${m.windowHours} hours, so you would be chasing the price`;
  if (m && flag === "HIGH_VOLATILITY" && m.volatilityAnnualised !== undefined) return `${m.token} volatility is ${Math.round(m.volatilityAnnualised * 100)}%, very high`;
  return FLAG_TEXT[flag];
};
const list = (flags: Flag[], f: Facts) => flags.map((x) => flagText(f, x)).join(", ");
const marketLine = (f: Facts) =>
  f.market ? `${f.market.token} is ${f.market.priceChangePct2h >= 0 ? "up" : "down"} ${Math.abs(f.market.priceChangePct2h)}% in ${f.market.windowHours} hours${f.market.volatilityAnnualised !== undefined ? ` (volatility ${Math.round(f.market.volatilityAnnualised * 100)}%)` : ""}. ` : "";

export function templateText(f: Facts, decision: Decision) {
  const w = what(f.request);
  const a = f.request.amount;
  const left = f.budgetLeftInr;
  const goal = `${f.limits.goalName} (₹${f.goalProgressInr} of ₹${f.limits.goalAmountInr})`;
  if (decision === "ALLOW") {
    return {
      spendAgentSays: `${w} for ₹${a} is a fair treat, and you still have ₹${left} left this month.`,
      saveAgentSays: `${marketLine(f)}Small and within budget, so I agree. Your ${goal} stays on track.`,
      finalReason: "Within your limit and no impulse signs. Allowed.",
    };
  }
  if (decision === "BLOCK_AND_SAVE") {
    return {
      spendAgentSays: `I would enjoy ${w}, but I can't argue with the signs: ${list(f.flags, f) || "it looks impulsive"}.`,
      saveAgentSays: `₹${a} is better in your ${goal}. You have ₹${left} left this month.`,
      finalReason: `Blocked because ${list(f.flags, f) || "it looks impulsive"}. The ₹${a} goes to your savings.`,
    };
  }
  return {
    spendAgentSays: `${w} is a big one, so I will ask ${f.limits.friend} for backup.`,
    saveAgentSays: `₹${a} is above your ₹${f.limits.perPurchaseLimitInr} limit and would eat ${Math.round((a / f.limits.monthlyBudgetInr) * 100)}% of your monthly budget.`,
    finalReason: `Above your ₹${f.limits.perPurchaseLimitInr} limit, so it waits for ${f.limits.friend}'s approval.`,
  };
}

export const friendName = (rules: UserRules) => rules.friendEnsName.split(".")[0].replace(/^./, (c) => c.toUpperCase());
