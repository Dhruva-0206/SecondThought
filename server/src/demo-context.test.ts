import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agentConfig } from "./config.ts";
import { buildContext } from "./decide.ts";
import { addDecision } from "./store.ts";

describe("demo account counts", () => {
  it("start clean for the demo account and keep counting for everyone else", () => {
    process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "st-"));
    const createdAt = new Date().toISOString();
    for (const ensName of ["dhruva.secondthought.eth", "alice.secondthought.eth"])
      for (let i = 0; i < 4; i++)
        addDecision({ ensName, amountInr: 250, kind: "PURCHASE", category: "coffee", decision: { requestId: `${ensName}${i}`, decision: "ALLOW", createdAt } as never });
    const rules = agentConfig.rules;
    const demo = buildContext("dhruva.secondthought.eth", rules);
    expect(demo.categoryCountsThisWeek).toEqual({});
    expect(demo.budgetLeftInr).toBe(rules.monthlyBudget);
    const alice = buildContext("alice.secondthought.eth", rules);
    expect(alice.categoryCountsThisWeek).toEqual({ coffee: 4 });
    expect(alice.budgetLeftInr).toBe(rules.monthlyBudget - 1000);
  });
});
