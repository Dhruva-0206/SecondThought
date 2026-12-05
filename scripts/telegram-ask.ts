// tsx scripts/telegram-ask.ts "Should I buy X for ₹Y?" -> runs the chat handler for the linked friend chat: real decision on
// testnet, replies delivered through the real Bot API. It does not poll, so it can run next to the hosted bot.
process.loadEnvFile(".env");
const { telegramChat } = await import("../server/telegram/live-chat.ts");
const { friendChatId, token } = await import("../server/telegram/client.ts");
const chatId = Number(friendChatId());
if (!token() || !chatId) throw new Error("TELEGRAM_BOT_TOKEN and a linked friend chat are needed");
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const res = await realFetch(url, init);
  if (String(url).includes("api.telegram.org")) console.log(`sendMessage ${res.status}:\n${(JSON.parse(String(init?.body)) as { text: string }).text}\n`);
  return res;
};
await telegramChat(chatId, process.argv[2] ?? "Test: should I buy a late-night Zomato order for ₹650?");
process.exit(0);
