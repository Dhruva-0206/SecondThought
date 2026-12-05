import { expect, test } from "vitest";
import { disciplineOf } from "../../shared/score.ts";
import type { AgentDecision } from "../../shared/types.ts";

const d = (over: Partial<AgentDecision>): AgentDecision => ({ requestId: "x", decision: "ALLOW", spendAgentSays: "", saveAgentSays: "", finalReason: "", txs: [], createdAt: "", ...over });
const cooled = (state: "EXECUTED" | "CANCELLED") => d({ decision: "BLOCK_AND_SAVE", cooloff: { state } as AgentDecision["cooloff"] });

test("no finished decision, no score", () => {
  expect(disciplineOf([])).toBeUndefined();
  expect(disciplineOf([d({ decision: "NEEDS_APPROVAL" })])).toBeUndefined();
});
test("average of points; open requests are ignored", () => {
  expect(disciplineOf([d({}), d({ decision: "BLOCK_AND_SAVE" }), d({ decision: "NEEDS_APPROVAL" })])).toEqual({ score: 85, streak: 2 });
});
test("buying anyway or a refusal ends the streak", () => {
  expect(disciplineOf([d({}), cooled("EXECUTED"), d({})])).toEqual({ score: 67, streak: 1 });
  expect(disciplineOf([d({ decision: "NEEDS_APPROVAL", outcome: { result: "REFUSED", txs: [] } }), d({})])!.streak).toBe(0);
  expect(disciplineOf([cooled("CANCELLED")])).toEqual({ score: 90, streak: 1 });
});
test("only the last 20 count towards the score", () => {
  expect(disciplineOf([...Array(20).fill(d({})), ...Array(5).fill(cooled("EXECUTED"))])).toEqual({ score: 100, streak: 20 });
});
