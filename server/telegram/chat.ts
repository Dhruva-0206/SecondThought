// Chat with the bot: "should I buy X for ₹Y?" -> the normal decision, with the Future You line and proof links. Flag: telegramChat.
import { parseAsk } from "../../shared/ask.ts";
import type { AgentDecision, DecisionRequest } from "../../shared/types.ts";
import { hourlyLimiter } from "../src/ratelimit.ts";

export interface ChatDeps {
  user: string; // whose rules and wallet the chat uses
  decide: (req: DecisionRequest) => Promise<AgentDecision>;
  send: (chatId: number, text: string) => Promise<unknown>;
  remember: (requestId: string, chatId: string) => void; // so the asker hears the friend's answer
  webUrl: string;
  apiUrl?: string;
}

export const HELP = "Ask me before you buy, for example:\nShould I buy sneakers for ₹4500?";
const MAX_INR = 10_000_000;

// Money moves on a decision, so a message must look like a question about buying, not just contain a number.
export const looksLikeAsk = (text: string) => /\b(?:buy|order|purchase|get)\b|₹|\brs\.?\s*\d|\d\s*rupees/i.test(text);

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const HEAD = { ALLOW: "✅ Allowed", BLOCK_AND_SAVE: "🛑 Blocked, saved instead", NEEDS_APPROVAL: "🤝 Your friend has to approve" } as const;
const LABEL: Record<string, string> = { PAYMENT: "Payment", SAVINGS: "Savings transfer", DEFI: "Savings swap (SaucerSwap)", HCS: "Audit log (HCS)" };

export function answerText(d: AgentDecision, deps: Pick<ChatDeps, "user" | "webUrl" | "apiUrl">): string {
  return [
    `${HEAD[d.decision]}: ${d.item ?? "purchase"}, ${inr(d.amountInr ?? 0)}`,
    d.finalReason,
    d.futureYouSays ? `\n👴 Future you, at 60: ${d.futureYouSays}` : "",
    d.decision === "NEEDS_APPROVAL" ? "\nNothing moves until your friend answers." : "",
    "\nProof (testnet):",
    ...d.txs.map((t) => `${LABEL[t.kind] ?? t.kind}: ${t.url}`),
    deps.apiUrl ? `Recompute the hash: ${deps.apiUrl}/verify/${d.requestId}` : "",
    `History for ${deps.user}: ${deps.webUrl}/history`,
  ].filter(Boolean).join("\n");
}

export function createChat(deps: ChatDeps, limit = hourlyLimiter(6, 30)) {
  const busy = new Set<number>();
  return async (chatId: number, text: string): Promise<void> => {
    const ask = parseAsk(text);
    if (!looksLikeAsk(text) || !ask.amount) return void (await deps.send(chatId, HELP));
    if (ask.amount > MAX_INR) return void (await deps.send(chatId, "That price is too large for this demo."));
    if (busy.has(chatId)) return void (await deps.send(chatId, "Still thinking about your last question."));
    try { limit(String(chatId)); } catch (e) { return void (await deps.send(chatId, (e as Error).message)); }
    busy.add(chatId);
    try {
      await deps.send(chatId, `Your agents are debating ${ask.item}, ${inr(ask.amount)}… (about 10 seconds)`);
      let d: AgentDecision;
      try {
        d = await deps.decide({ kind: "PURCHASE", userEnsName: deps.user, amount: ask.amount, item: ask.item, merchant: "Telegram" });
      } catch (e) {
        console.error(`telegram ask failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
        return void (await deps.send(chatId, "Something went wrong on our side. Check History before you ask again."));
      }
      if (d.decision === "NEEDS_APPROVAL") deps.remember(d.requestId, String(chatId));
      await deps.send(chatId, answerText(d, deps));
    } finally {
      busy.delete(chatId);
    }
  };
}
