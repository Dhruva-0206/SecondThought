// Telegram Bot API over plain fetch (no SDK). The friend gets one message per NEEDS_APPROVAL with Approve / Refuse buttons.
import { readFileSync, writeFileSync } from "node:fs";
import type { AgentDecision, ApprovalOutcome, ApprovalRecordValue } from "../../shared/types.ts";
import { dataFile, decisionById, patchDecision } from "../src/store.ts";

export const token = (): string => process.env.TELEGRAM_BOT_TOKEN ?? "";

// The friend's chat id: from .env, else learned by /start and kept in DATA_DIR (default server/data/, git-ignored).
const file = () => dataFile("telegram.json");
export function friendChatId(): string {
  if (process.env.TELEGRAM_FRIEND_CHAT_ID) return process.env.TELEGRAM_FRIEND_CHAT_ID;
  try { return String((JSON.parse(readFileSync(file(), "utf8")) as { chatId?: string | number }).chatId ?? ""); } catch { return ""; }
}
export function learnFriendChatId(chatId: string): void {
  writeFileSync(file(), JSON.stringify({ chatId }, null, 2));
}

export async function tg<T = unknown>(method: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const call = () =>
    fetch(`https://api.telegram.org/bot${token()}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  // The host sometimes fails to reach Telegram ("fetch failed"): try once more. getUpdates has its own loop.
  const res = await call().catch((e) => {
    if (!(e instanceof TypeError) || method === "getUpdates") throw e;
    return call();
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  // Never include the URL in errors: it contains the bot token.
  if (!json.ok) throw new Error(`Telegram ${method} failed (${res.status}): ${json.description ?? "no description"}`);
  return json.result as T;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

// "<user> wants <item> for ₹<amount>. Save agent says: <reason>"
export function approvalText(user: string, d: Pick<AgentDecision, "item" | "amountInr" | "saveAgentSays">): string {
  return `${user} wants ${d.item ?? "a purchase"} for ${inr(d.amountInr ?? 0)}. Save agent says: ${d.saveAgentSays}`;
}

// callback_data is at most 64 bytes: "A:<uuid>" / "R:<uuid>" fits.
export function approvalButtons(requestId: string) {
  return { inline_keyboard: [[{ text: "Approve ✓", callback_data: `A:${requestId}` }, { text: "Refuse ✗", callback_data: `R:${requestId}` }]] };
}
export function parseCallback(data: string | undefined): { requestId: string; value: ApprovalRecordValue } | null {
  const m = /^([AR]):([0-9a-f-]{36})$/i.exec(data ?? "");
  return m ? { requestId: m[2], value: m[1] === "A" ? "APPROVED" : "REFUSED" } : null;
}

// Sends the approval request to the friend. Fire-and-forget: a Telegram outage must never break /decide.
export function notifyFriend(user: string, d: AgentDecision): void {
  const chatId = friendChatId();
  if (!token() || !chatId || d.decision !== "NEEDS_APPROVAL") return;
  tg<{ message_id: number }>("sendMessage", { chat_id: chatId, text: approvalText(user, d), reply_markup: approvalButtons(d.requestId) })
    .then((m) => patchDecision(d.requestId, (s) => { s.telegram = { chatId, messageId: m.message_id }; }))
    .catch((e) => console.error(`telegram notify failed: ${(e as Error).message.split(/\r?\n/)[0]}`));
}

export function resultText(value: ApprovalRecordValue, ensUrl: string | undefined, outcome?: Pick<ApprovalOutcome, "result" | "note" | "txs">): string {
  const lines = [`${value === "APPROVED" ? "✓ Approved" : "✗ Refused"} on ENS${ensUrl ? `: ${ensUrl}` : ""}`];
  if (outcome?.result === "EXECUTED") lines.push("Paid ✓", ...outcome.txs.map((t) => `${t.kind}: ${t.url}`));
  if (outcome?.result === "FAILED") lines.push("Approved, but it could not be executed.");
  if (outcome?.result === "REFUSED") lines.push("Nothing moved.");
  if (outcome?.note && outcome.result !== "REFUSED") lines.push(outcome.note);
  return lines.join("\n");
}

// A later retry (web poll or /history) can finish what failed on the tap: edit the friend's message so it shows the final result.
export async function updateFriendMessage(requestId: string): Promise<void> {
  const d = decisionById(requestId);
  const o = d?.decision.outcome;
  if (!token() || !d?.telegram || !o || o.result === "FAILED") return;
  const value: ApprovalRecordValue = o.result === "REFUSED" ? "REFUSED" : "APPROVED";
  const text = `${approvalText(d.ensName, d.decision)}\n\n${resultText(value, undefined, o)}`;
  await tg("editMessageText", { chat_id: d.telegram.chatId, message_id: d.telegram.messageId, text }).catch((e) => {
    const m = (e as Error).message;
    if (!m.includes("message is not modified")) console.error(`telegram update failed: ${m.split(/\r?\n/)[0]}`);
  });
}
