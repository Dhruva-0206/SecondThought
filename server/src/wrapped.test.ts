import { expect, test } from "vitest";
import type { AgentDecision } from "../../shared/types.ts";
import { wrappedOf } from "../../shared/wrapped.ts";

const d = (over: Partial<AgentDecision>): AgentDecision => ({ requestId: "x", decision: "BLOCK_AND_SAVE", spendAgentSays: "", saveAgentSays: "", finalReason: "", txs: [], createdAt: "", ...over });

test("counts only blocked purchases and picks the biggest", () => {
  const w = wrappedOf([
    d({ requestId: "a", item: "Pizza", amountInr: 800, futureValue: 66000 }),
    d({ requestId: "b", item: "Shoes", amountInr: 900, futureValue: 75000, txs: [{ chain: "hedera-testnet", kind: "HCS", txId: "t", url: "https://h" }] }),
    d({ requestId: "c", decision: "ALLOW", item: "Coffee", amountInr: 5000 }),
    d({ requestId: "d", item: "Trade ETH → LINK", amountInr: 999 }),
    d({ requestId: "e", item: "Bought anyway", amountInr: 950, cooloff: { state: "EXECUTED" } as AgentDecision["cooloff"] }),
  ]);
  expect(w).toEqual({ savedInr: 1700, blocked: 2, decisions: 5, at60Inr: 141000, best: { item: "Shoes", amountInr: 900, requestId: "b", hcsUrl: "https://h" } });
});
test("an empty history has no best save", () => {
  expect(wrappedOf([])).toEqual({ savedInr: 0, blocked: 0, decisions: 0, at60Inr: 0 });
});
