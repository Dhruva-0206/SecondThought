// Deterministic rule layer. It sets the baseline decision; the LLM can only make it stricter (see llm.ts).
import type { Decision, DecisionContext, DecisionRequest, UserRules } from "../../shared/types.ts";
import type { AgentConfig } from "../src/config.ts";

export type Flag =
  | "OVER_LIMIT"
  | "IMPULSE_KEYWORD"
  | "IMPULSE_CATEGORY"
  | "LATE_NIGHT"
  | "LOW_BUDGET"
  | "REPEAT_CATEGORY"
  | "PRICE_SPIKE"
  | "HIGH_VOLATILITY"
  | "TOO_MANY_TRADES";

export interface RuleResult {
  decision: Decision;
  flags: Flag[];
  category?: string; // PURCHASE only
}

const haystack = (req: DecisionRequest) => `${req.item ?? ""} ${req.merchant ?? ""}`.toLowerCase();

// First category whose keyword appears in the item or merchant.
export function categorize(req: DecisionRequest, cfg: Pick<AgentConfig, "categories">): string | undefined {
  const h = haystack(req);
  return Object.entries(cfg.categories).find(([, words]) => words.some((w) => h.includes(w.toLowerCase())))?.[0];
}

// Hour of day in IST (UTC+5:30), 0-23.
export function istHour(now: Date): number {
  return new Date(now.getTime() + 330 * 60_000).getUTCHours();
}

export function isLateNight(now: Date, from: number, to: number): boolean {
  const h = istHour(now);
  return from > to ? h >= from || h < to : h >= from && h < to;
}

export function applyRules(
  req: DecisionRequest,
  rules: UserRules,
  ctx: DecisionContext,
  cfg: AgentConfig,
  now: Date = new Date(),
): RuleResult {
  const flags: Flag[] = [];
  const t = cfg.thresholds;

  // 1. Over the per-purchase limit: the friend must approve. This always wins.
  if (req.amount > rules.perPurchaseLimit) {
    return { decision: "NEEDS_APPROVAL", flags: ["OVER_LIMIT"], category: req.kind === "PURCHASE" ? categorize(req, cfg) : undefined };
  }

  let category: string | undefined;
  if (req.kind === "PURCHASE") {
    category = categorize(req, cfg);
    const h = haystack(req);
    if (cfg.impulseKeywords.some((k) => h.includes(k.toLowerCase()))) flags.push("IMPULSE_KEYWORD");
    if (category && cfg.impulseCategories.includes(category)) flags.push("IMPULSE_CATEGORY");
    if (req.amount >= t.lateNight.minAmountInr && isLateNight(now, t.lateNight.fromHourIst, t.lateNight.toHourIst)) flags.push("LATE_NIGHT");
    const leftAfter = ctx.budgetLeftInr - req.amount;
    if (leftAfter < (rules.monthlyBudget * t.lowBudgetLeftPct) / 100) flags.push("LOW_BUDGET");
    if (category && (ctx.categoryCountsThisWeek?.[category] ?? 0) >= t.repeatCategoryPerWeek) flags.push("REPEAT_CATEGORY");
  } else {
    if (ctx.priceChangePct !== undefined && ctx.priceChangePct > t.priceSpikePct) flags.push("PRICE_SPIKE");
    if (ctx.volatility !== undefined && ctx.volatility > t.volatilityLimit) flags.push("HIGH_VOLATILITY");
    if ((ctx.tradesThisWeek ?? 0) > t.maxTradesPerWeek) flags.push("TOO_MANY_TRADES");
  }

  return { decision: flags.length ? "BLOCK_AND_SAVE" : "ALLOW", flags, category };
}
