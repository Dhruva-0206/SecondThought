import { afterEach, describe, expect, it, vi } from "vitest";
import type { DecisionContext, DecisionRequest } from "../../shared/types.ts";
import { canonicalJson, configRulesHash, loadRules } from "../src/config.ts";
import { createEngine } from "./index.ts";
import { applyStricterOnly, askLlm, parseLlmJson, promptHash, provider, type LlmOutput } from "./llm.ts";

const rules = loadRules("t.secondthought.eth");
const ctx: DecisionContext = { budgetLeftInr: 15000, goalProgressInr: 1200, recentDecisions: [] };
const day = () => new Date("2026-12-04T08:30:00Z");
const coffee: DecisionRequest = { kind: "PURCHASE", userEnsName: rules.ensName, amount: 250, item: "Coffee", merchant: "Cafe" };
const zomato: DecisionRequest = { ...coffee, amount: 800, item: "Late-night Zomato order", merchant: "Zomato" };
const laptop: DecisionRequest = { ...coffee, amount: 20000, item: "Laptop", merchant: "Croma" };
const llmSays = (suggested: LlmOutput["suggested"]) => async (): Promise<LlmOutput> => ({
  spendAgentSays: "spend", saveAgentSays: "save", finalReason: "llm reason", suggested,
});

describe("stricter-only guard", () => {
  it("only ALLOW -> BLOCK_AND_SAVE can change a decision", () => {
    expect(applyStricterOnly("ALLOW", "BLOCK_AND_SAVE")).toBe("BLOCK_AND_SAVE");
    expect(applyStricterOnly("ALLOW", "ALLOW")).toBe("ALLOW");
    expect(applyStricterOnly("ALLOW", "NEEDS_APPROVAL")).toBe("ALLOW");
    expect(applyStricterOnly("BLOCK_AND_SAVE", "ALLOW")).toBe("BLOCK_AND_SAVE");
    expect(applyStricterOnly("NEEDS_APPROVAL", "ALLOW")).toBe("NEEDS_APPROVAL");
    expect(applyStricterOnly("NEEDS_APPROVAL", "BLOCK_AND_SAVE")).toBe("NEEDS_APPROVAL");
    expect(applyStricterOnly("ALLOW", undefined)).toBe("ALLOW");
    expect(applyStricterOnly("ALLOW", "garbage")).toBe("ALLOW");
  });
  it("engine: LLM can escalate an allowed purchase", async () => {
    const r = await createEngine(llmSays("BLOCK_AND_SAVE"), day).decide(coffee, rules, ctx);
    expect(r.decision).toBe("BLOCK_AND_SAVE");
    expect(r.finalReason).toBe("llm reason");
  });
  it("engine: LLM can never downgrade a block or an approval", async () => {
    const blocked = await createEngine(llmSays("ALLOW"), day).decide(zomato, rules, ctx);
    expect(blocked.decision).toBe("BLOCK_AND_SAVE");
    expect(blocked.finalReason).not.toBe("llm reason"); // template reason, so text matches the real outcome
    const big = await createEngine(llmSays("ALLOW"), day).decide(laptop, rules, ctx);
    expect(big.decision).toBe("NEEDS_APPROVAL");
  });
  it("engine: NEEDS_APPROVAL from rules stays even if the LLM suggests a block", async () => {
    expect((await createEngine(llmSays("BLOCK_AND_SAVE"), day).decide(laptop, rules, ctx)).decision).toBe("NEEDS_APPROVAL");
  });
});

describe("template fallback", () => {
  it("uses templates when there is no LLM answer", async () => {
    const r = await createEngine(async () => undefined, day).decide(zomato, rules, ctx);
    expect(r.decision).toBe("BLOCK_AND_SAVE");
    expect(r.saveAgentSays).toContain("Goa trip");
    expect(r.finalReason).toContain("₹800");
  });
  it("allowed purchase gets an ALLOW template with real numbers", async () => {
    const r = await createEngine(async () => undefined, day).decide(coffee, rules, ctx);
    expect(r.decision).toBe("ALLOW");
    expect(r.spendAgentSays).toContain("₹250");
    expect(r.spendAgentSays).toContain("₹15000");
  });
  it("needs-approval template names the friend", async () => {
    const r = await createEngine(async () => undefined, day).decide(laptop, rules, ctx);
    expect(r.finalReason).toContain("Shan");
  });
});

describe("llm module", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("parses strict JSON and rejects bad shapes", () => {
    const good = '{"spendAgentSays":"a","saveAgentSays":"b","finalReason":"c","suggested":"BLOCK_AND_SAVE"}';
    expect(parseLlmJson(good)?.suggested).toBe("BLOCK_AND_SAVE");
    expect(parseLlmJson(`here you go: ${good}`)?.finalReason).toBe("c");
    expect(parseLlmJson('{"spendAgentSays":"a"}')).toBeUndefined();
    expect(parseLlmJson("not json")).toBeUndefined();
    expect(parseLlmJson('{"spendAgentSays":"","saveAgentSays":"b","finalReason":"c","suggested":"ALLOW"}')).toBeUndefined();
    expect(parseLlmJson('{"spendAgentSays":"a","saveAgentSays":"b","finalReason":"c","suggested":"NEEDS_APPROVAL"}')?.suggested).toBe("ALLOW");
  });
  it("picks the provider from the env", () => {
    expect(provider({})).toBeUndefined();
    expect(provider({ OPENAI_API_KEY: "x" })).toBe("openai");
    expect(provider({ ANTHROPIC_API_KEY: "x", OPENAI_API_KEY: "y" })).toBe("anthropic");
  });
  it("returns undefined with no key and when the call fails", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const facts = { request: { kind: "PURCHASE" as const, amount: 1 }, persona: { name: "x", salaryInr: 1, age: 21 }, limits: { perPurchaseLimitInr: 1, monthlyBudgetInr: 1, goalName: "g", goalAmountInr: 1, friend: "f" }, budgetLeftInr: 1, goalProgressInr: 0, flags: [], baseline: "ALLOW" as const, futureValueInr: 83 };
    expect(await askLlm(facts)).toBeUndefined();
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal("fetch", async () => { throw new Error("network down"); });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await askLlm(facts)).toBeUndefined();
  });
});

describe("hashes", () => {
  it("canonical JSON ignores key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
  });
  it("rulesHash and promptHash are stable sha256 hex", () => {
    expect(configRulesHash()).toMatch(/^[0-9a-f]{64}$/);
    expect(configRulesHash()).toBe(configRulesHash());
    expect(promptHash()).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("trade market numbers in the debate (template fallback)", () => {
  it("quotes the real price change when the price spiked", async () => {
    const engine = createEngine(async () => undefined);
    const req = { kind: "TRADE" as const, userEnsName: "t.secondthought.eth", amount: 300, tokenIn: "ETH", tokenOut: "LINK" };
    const out = await engine.decide(req, rules, { budgetLeftInr: 15000, goalProgressInr: 0, recentDecisions: [], priceChangePct: 25, volatility: 0.3 });
    expect(out.decision).toBe("BLOCK_AND_SAVE");
    expect(out.finalReason).toContain("LINK is up 25% in 2 hours");
  });
  it("mentions the market on an allowed trade too", async () => {
    const engine = createEngine(async () => undefined);
    const req = { kind: "TRADE" as const, userEnsName: "t.secondthought.eth", amount: 300, tokenIn: "ETH", tokenOut: "LINK" };
    const out = await engine.decide(req, rules, { budgetLeftInr: 15000, goalProgressInr: 0, recentDecisions: [], priceChangePct: 1.2, volatility: 0.1 });
    expect(out.decision).toBe("ALLOW");
    expect(out.saveAgentSays).toContain("LINK is up 1.2% in 2 hours");
  });
});

describe("Future You (third agent)", () => {
  it("template fallback: one line with the grown number, for every decision", async () => {
    for (const req of [coffee, zomato, laptop]) {
      const r = await createEngine(async () => undefined, day).decide(req, rules, ctx);
      expect(r.futureValue).toBe(Math.round(req.amount * 1.12 ** 39)); // demo persona age 21
      expect(r.futureYouSays).toMatch(/^That ₹[\d,]+ is ₹[\d,]+ to me at 60\.$/);
    }
  });
  it("uses the LLM line when it quotes the number", async () => {
    const llm = async (): Promise<LlmOutput> => ({ spendAgentSays: "s", saveAgentSays: "s", finalReason: "r", suggested: "ALLOW", futureYouSays: "Coffee now, ₹21,000 less for me at 60." });
    const r = await createEngine(llm, day).decide(coffee, rules, ctx);
    expect(r.futureYouSays).toBe("Coffee now, ₹21,000 less for me at 60.");
  });
});

describe("llm parse: futureYouSays", () => {
  const base = { spendAgentSays: "a", saveAgentSays: "b", finalReason: "c", suggested: "ALLOW" };
  it("keeps a short line and drops a bad one without failing the reply", () => {
    expect(parseLlmJson(JSON.stringify({ ...base, futureYouSays: " That ₹800 is ₹66,000 to me at 60. " }))?.futureYouSays).toBe("That ₹800 is ₹66,000 to me at 60.");
    expect(parseLlmJson(JSON.stringify({ ...base, futureYouSays: 42 }))).toEqual(base);
    expect(parseLlmJson(JSON.stringify(base))).toEqual(base);
  });
});
