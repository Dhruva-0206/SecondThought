import { describe, expect, it } from "vitest";
import { agentConfig, configRulesHash, rulesHash } from "../src/config.ts";

describe("rulesHash(rules)", () => {
  it("equals the default hash when the rules are the config values (what ENS holds)", () => {
    const fromEns = { ...agentConfig.rules, ensName: "someone.secondthought.eth", rulesHash: "whatever" };
    expect(rulesHash(fromEns)).toBe(configRulesHash());
  });
  it("changes when a rule changes, so a tampered ENS record is not verified", () => {
    const tampered = { ...agentConfig.rules, perPurchaseLimit: 999999 };
    expect(rulesHash(tampered)).not.toBe(configRulesHash());
  });
});
