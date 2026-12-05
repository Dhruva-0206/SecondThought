import { expect, test } from "vitest";
import type { AgentDecision, DecisionRequest } from "../../shared/types.ts";
import { HELP, createChat, looksLikeAsk } from "./chat.ts";
import { hourlyLimiter } from "../src/ratelimit.ts";

const decision = (over: Partial<AgentDecision> = {}): AgentDecision => ({
  requestId: "r1", decision: "BLOCK_AND_SAVE", spendAgentSays: "s", saveAgentSays: "v", finalReason: "Late-night impulse.",
  futureYouSays: "That ₹800 is ₹66,000 to me.", amountInr: 800, item: "pizza",
  txs: [{ chain: "hedera-testnet", kind: "HCS", txId: "t", url: "https://hashscan.io/x" }], createdAt: "2026-12-05T00:00:00Z", ...over,
});
function setup(d = decision()) {
  const sent: string[] = [], asked: DecisionRequest[] = [], remembered: string[] = [];
  const chat = createChat({ user: "a.secondthought.eth", webUrl: "https://web", apiUrl: "https://api", decide: async (r) => (asked.push(r), d), send: async (_c, t) => sent.push(t), remember: (id) => remembered.push(id) }, hourlyLimiter(1, 10));
  return { chat, sent, asked, remembered };
}

test("a question becomes one decision with the Future You line and proof links", async () => {
  const { chat, sent, asked } = setup();
  await chat(7, "should I buy pizza for ₹800?");
  expect(asked[0]).toMatchObject({ kind: "PURCHASE", amount: 800, item: "pizza", userEnsName: "a.secondthought.eth" });
  expect(sent[1]).toContain("Blocked");
  expect(sent[1]).toContain("Future you, at 60");
  expect(sent[1]).toContain("https://hashscan.io/x");
  expect(sent[1]).toContain("https://api/verify/r1");
});
test("chatter with a number never decides", async () => {
  const { chat, sent, asked } = setup();
  await chat(7, "see you at 5");
  await chat(7, "should I buy this?");
  expect(asked).toHaveLength(0);
  expect(sent).toEqual([HELP, HELP]);
  expect(looksLikeAsk("pizza ₹300")).toBe(true);
});
test("the hourly allowance stops the second question", async () => {
  const { chat, asked, sent } = setup();
  await chat(7, "buy pizza ₹800");
  await chat(7, "buy pizza ₹800");
  expect(asked).toHaveLength(1);
  expect(sent.at(-1)).toMatch(/Too many/);
});
test("an approval request remembers who asked", async () => {
  const { chat, remembered } = setup(decision({ decision: "NEEDS_APPROVAL" }));
  await chat(7, "buy a laptop for 50000");
  expect(remembered).toEqual(["r1"]);
});
