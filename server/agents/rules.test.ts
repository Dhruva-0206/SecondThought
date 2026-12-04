import { describe, expect, it } from "vitest";
import type { DecisionContext, DecisionRequest } from "../../shared/types.ts";
import { agentConfig, loadRules } from "../src/config.ts";
import { applyRules, categorize, isLateNight } from "./rules.ts";

const rules = loadRules("t.secondthought.eth");
const ctx = (over: Partial<DecisionContext> = {}): DecisionContext => ({
  budgetLeftInr: 15000,
  goalProgressInr: 0,
  recentDecisions: [],
  ...over,
});
const purchase = (over: Partial<DecisionRequest> = {}): DecisionRequest => ({
  kind: "PURCHASE", userEnsName: rules.ensName, amount: 250, item: "Coffee", merchant: "Corner Cafe", ...over,
});
const trade = (over: Partial<DecisionRequest> = {}): DecisionRequest => ({
  kind: "TRADE", userEnsName: rules.ensName, amount: 500, tokenIn: "USDC", tokenOut: "HBAR", ...over,
});
// 14:00 IST (daytime) and 23:30 IST (late night), as UTC instants.
const day = new Date("2026-12-04T08:30:00Z");
const night = new Date("2026-12-04T18:00:00Z");
const run = (req: DecisionRequest, c = ctx(), now = day) => applyRules(req, rules, c, agentConfig, now);

describe("rule layer", () => {
  it("allows a small, normal purchase", () => {
    expect(run(purchase())).toMatchObject({ decision: "ALLOW", flags: [], category: "coffee" });
  });
  it("amount above the limit needs approval", () => {
    expect(run(purchase({ amount: 1001 })).decision).toBe("NEEDS_APPROVAL");
    expect(run(purchase({ amount: 1000 })).decision).toBe("ALLOW");
  });
  it("over the limit wins over impulse signals", () => {
    const r = run(purchase({ amount: 20000, item: "Zomato" }), ctx(), night);
    expect(r).toMatchObject({ decision: "NEEDS_APPROVAL", flags: ["OVER_LIMIT"] });
  });
  it("impulse keyword blocks and saves", () => {
    const r = run(purchase({ amount: 800, item: "Late-night Zomato order", merchant: "Zomato" }));
    expect(r.decision).toBe("BLOCK_AND_SAVE");
    expect(r.flags).toContain("IMPULSE_KEYWORD");
    expect(r.flags).toContain("IMPULSE_CATEGORY");
    expect(r.category).toBe("food delivery");
  });
  it("impulse category without a keyword blocks (myntra = shopping)", () => {
    const r = run(purchase({ item: "Shirt", merchant: "Myntra" }));
    expect(r.flags).toEqual(["IMPULSE_CATEGORY"]);
    expect(r.decision).toBe("BLOCK_AND_SAVE");
  });
  it("late night blocks a purchase of 500 or more, not a small one", () => {
    expect(run(purchase({ amount: 600, item: "Book", merchant: "Store" }), ctx(), night).flags).toEqual(["LATE_NIGHT"]);
    expect(run(purchase({ amount: 250 }), ctx(), night).decision).toBe("ALLOW");
    expect(run(purchase({ amount: 600, item: "Book", merchant: "Store" }), ctx(), day).decision).toBe("ALLOW");
  });
  it("late-night window wraps midnight and uses IST", () => {
    expect(isLateNight(new Date("2026-12-04T16:30:00Z"), 22, 5)).toBe(true); // 22:00 IST
    expect(isLateNight(new Date("2026-12-04T23:29:00Z"), 22, 5)).toBe(true); // 04:59 IST
    expect(isLateNight(new Date("2026-12-04T23:30:00Z"), 22, 5)).toBe(false); // 05:00 IST
    expect(isLateNight(new Date("2026-12-04T16:29:00Z"), 22, 5)).toBe(false); // 21:59 IST
  });
  it("budget left under 20% after the purchase blocks", () => {
    // 15000 budget, 20% = 3000. 3500 left, a 600 purchase leaves 2900.
    expect(run(purchase({ amount: 600, item: "Book", merchant: "Store" }), ctx({ budgetLeftInr: 3500 })).flags).toEqual(["LOW_BUDGET"]);
    expect(run(purchase({ amount: 400, item: "Book", merchant: "Store" }), ctx({ budgetLeftInr: 3500 })).decision).toBe("ALLOW");
  });
  it("same category 3+ times this week blocks", () => {
    expect(run(purchase(), ctx({ categoryCountsThisWeek: { coffee: 3 } })).flags).toEqual(["REPEAT_CATEGORY"]);
    expect(run(purchase(), ctx({ categoryCountsThisWeek: { coffee: 2 } })).decision).toBe("ALLOW");
  });
  it("trade: price up more than 20% blocks", () => {
    expect(run(trade(), ctx({ priceChangePct: 30 })).flags).toEqual(["PRICE_SPIKE"]);
    expect(run(trade(), ctx({ priceChangePct: 20 })).decision).toBe("ALLOW");
  });
  it("trade: high volatility blocks", () => {
    expect(run(trade(), ctx({ volatility: 0.8 })).flags).toEqual(["HIGH_VOLATILITY"]);
    expect(run(trade(), ctx({ volatility: 0.2 })).decision).toBe("ALLOW");
  });
  it("trade: more than 3 trades this week blocks", () => {
    expect(run(trade(), ctx({ tradesThisWeek: 4 })).flags).toEqual(["TOO_MANY_TRADES"]);
    expect(run(trade(), ctx({ tradesThisWeek: 3 })).decision).toBe("ALLOW");
  });
  it("trade without market data is allowed", () => {
    expect(run(trade()).decision).toBe("ALLOW");
  });
  it("categorize picks the first matching category", () => {
    expect(categorize(purchase({ item: "Phone", merchant: "Croma" }), agentConfig)).toBe("gadgets");
    expect(categorize(purchase({ item: "Rent", merchant: "Landlord" }), agentConfig)).toBeUndefined();
  });
});
