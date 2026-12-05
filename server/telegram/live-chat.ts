// The chat wired to the real server: the same decide() as the web app, and replies through the Bot API.
import { engine } from "../agents/index.ts";
import { decide } from "../src/decide.ts";
import { demoUser } from "../src/demo.ts";
import { patchDecision } from "../src/store.ts";
import { createChat, type ChatDeps } from "./chat.ts";
import { tg } from "./client.ts";

// Built per message: .env is loaded after the imports.
const deps = (): ChatDeps => ({
  user: process.env.TELEGRAM_CHAT_USER || demoUser(),
  decide: (req) => decide(engine, req),
  send: (chatId, text) => tg("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true }),
  remember: (id, chatId) => patchDecision(id, (s) => { s.askedBy = chatId; }),
  webUrl: (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",")[0].trim().replace(/\/$/, ""),
  apiUrl: process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : undefined,
});

let chat: ReturnType<typeof createChat> | undefined;
export const telegramChat = (chatId: number, text: string) => (chat ??= createChat(deps()))(chatId, text);
