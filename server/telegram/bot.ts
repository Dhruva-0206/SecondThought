// Telegram bot loop (long polling, so it works on a laptop without a public URL).
// /start links the friend's chat. A tap on Approve / Refuse writes the friend's ENS record with the friend key from .env,
// then runs the same execute-on-approval flow the web Friend page triggers (server/src/approval.ts).
import type { ApprovalRecordValue } from "../../shared/types.ts";
import { friendAnswer } from "../ens/friend.ts";
import { resolveApproval } from "../src/approval.ts";
import { decisionById } from "../src/store.ts";
import { approvalButtons, friendChatId, learnFriendChatId, parseCallback, resultText, tg, token } from "./client.ts";
import { HELP } from "./chat.ts";
import { telegramChat } from "./live-chat.ts";
import { featureOn } from "../src/features.ts";

interface Chat { id: number; type?: string }
interface Message { message_id: number; chat: Chat; text?: string }
interface CallbackQuery { id: string; data?: string; message?: Message }
interface Update { update_id: number; message?: Message; callback_query?: CallbackQuery }

const busy = new Set<string>(); // one ENS write per request, even if the friend taps twice
const firstLine = (e: unknown) => (e as Error).message.split(/\r?\n/)[0].slice(0, 200);

async function onStart(m: Message): Promise<void> {
  const chatId = String(m.chat.id);
  const friend = friendChatId();
  let text: string;
  if (!friend) {
    learnFriendChatId(chatId);
    text = `Linked ✓ You are the accountability friend. Big purchases will come here with Approve / Refuse buttons.\n\nYour chat id is ${chatId}. To keep it after a server reset, set TELEGRAM_FRIEND_CHAT_ID=${chatId} in .env.`;
  } else if (friend === chatId) {
    text = "You are the linked friend ✓ Approval requests will come here.";
  } else {
    text = "This bot already has a friend linked, so it will not send you approvals.";
  }
  if (featureOn("telegramChat")) text += `\n\n${HELP}`;
  await tg("sendMessage", { chat_id: m.chat.id, text });
}

async function onTap(cb: CallbackQuery): Promise<void> {
  const msg = cb.message;
  const parsed = parseCallback(cb.data);
  // Only the linked friend's chat may answer. Anyone else gets a refusal and nothing is written.
  if (!msg || !parsed || String(msg.chat.id) !== friendChatId()) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Only the linked friend can answer." });
    return;
  }
  const { requestId, value } = parsed;
  const d = decisionById(requestId);
  const original = msg.text ?? "";
  const edit = (extra: string, buttons = false) =>
    tg("editMessageText", { chat_id: msg.chat.id, message_id: msg.message_id, text: `${original}\n\n${extra}`, ...(buttons ? { reply_markup: approvalButtons(requestId) } : {}) });

  if (!d || d.decision.decision !== "NEEDS_APPROVAL") {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Unknown request." });
    return;
  }
  if (d.decision.outcome || busy.has(requestId)) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Already answered." });
    return;
  }
  busy.add(requestId);
  try {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Writing your answer to ENS…" });
    await edit(`⏳ ${value === "APPROVED" ? "Approving" : "Refusing"} on ENS (Sepolia, about 15 s)…`);
    const tx = await friendAnswer(d.ensName, requestId, value);
    const r = await resolveApproval(requestId, value);
    await edit(resultText(value, tx.url, r?.outcome));
    // Someone who asked from another chat hears the answer too.
    if (d.askedBy && d.askedBy !== String(msg.chat.id))
      await tg("sendMessage", { chat_id: d.askedBy, text: `Your friend answered about ${d.decision.item ?? "your purchase"}.\n${resultText(value, tx.url, r?.outcome)}` }).catch(() => undefined);
  } catch (e) {
    console.error(`telegram answer failed: ${firstLine(e)}`);
    await edit(`⚠ Could not save your answer: ${firstLine(e)}\nTry again.`, true).catch(() => undefined);
  } finally {
    busy.delete(requestId);
  }
}

async function handle(u: Update): Promise<void> {
  if (u.message?.text?.startsWith("/start")) return onStart(u.message);
  if (u.callback_query) return onTap(u.callback_query);
  const m = u.message;
  if (m?.text && !m.text.startsWith("/") && m.chat.type === "private" && featureOn("telegramChat")) return telegramChat(m.chat.id, m.text);
}

// Starts the polling loop if TELEGRAM_BOT_TOKEN is set. Never throws: the API keeps working without Telegram.
export function startTelegramBot(): void {
  if (!token()) return console.log("telegram: off (no TELEGRAM_BOT_TOKEN)");
  console.log(`telegram: on, friend chat ${friendChatId() ? "linked" : "not linked yet (send /start to the bot)"}`);
  let offset = 0;
  let lastError = "";
  void (async () => {
    for (;;) {
      try {
        const updates = await tg<Update[]>("getUpdates", { offset, timeout: 30, allowed_updates: ["message", "callback_query"] }, AbortSignal.timeout(40_000));
        lastError = "";
        for (const u of updates) {
          offset = u.update_id + 1;
          handle(u).catch((e) => console.error(`telegram update failed: ${firstLine(e)}`)); // taps take ~15 s; keep polling
        }
      } catch (e) {
        const m = firstLine(e);
        if (m !== lastError) console.error(`telegram: ${m}`); // e.g. 409 when a second server polls the same bot
        lastError = m;
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  })();
}
