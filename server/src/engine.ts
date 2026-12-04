// PLACEHOLDER engine. Shantanu's real engine (issues #14/#15) replaces this with one line in index.ts:
//   const engine: AgentEngine = realEngine;
import type { AgentEngine, Decision } from "../../shared/types.ts";
import { impulseKeywords } from "./config.ts";

const text = (d: Decision, amount: number, what: string) => ({
  ALLOW: {
    spendAgentSays: `${what} for ₹${amount} is a fair treat.`,
    saveAgentSays: "Small and within budget. I agree.",
    finalReason: "Within your limit and not impulsive. Allowed.",
  },
  BLOCK_AND_SAVE: {
    spendAgentSays: `I would enjoy ${what}, but it feels like a mood buy.`,
    saveAgentSays: `₹${amount} moves to your goal instead.`,
    finalReason: "Looks impulsive. Blocked, and the amount moved to savings.",
  },
  NEEDS_APPROVAL: {
    spendAgentSays: `${what} is big, so I will ask for backup.`,
    saveAgentSays: `₹${amount} is above your limit. Your friend must approve.`,
    finalReason: "Above your per-purchase limit. Sent to your friend for approval.",
  },
})[d];

export const placeholderEngine: AgentEngine = {
  async decide(req, rules, _ctx) {
    const what = req.item ?? req.merchant ?? (req.kind === "TRADE" ? `${req.tokenIn}->${req.tokenOut}` : "this");
    const haystack = `${req.item ?? ""} ${req.merchant ?? ""}`.toLowerCase();
    let decision: Decision = "ALLOW";
    if (req.amount > rules.perPurchaseLimit) decision = "NEEDS_APPROVAL";
    else if (impulseKeywords.some((k) => haystack.includes(k))) decision = "BLOCK_AND_SAVE";
    return { decision, ...text(decision, req.amount, what) };
  },
};
