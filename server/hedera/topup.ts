// pnpm hedera:topup -> operator refills USER to 100 HBAR (in steps of at most 20 HBAR).
import { assertWithinCap, balanceHbar, getClient, requireEnv } from "./client.ts";
import { transferHbar } from "./transfer.ts";

const TARGET = 100;
const userId = requireEnv("HEDERA_USER_ID");
const { client, operatorId } = getClient();
let balance = await balanceHbar(userId);
console.log(`USER ${userId} balance: ${balance} HBAR`);
while (balance < TARGET - 0.5) {
  const step = Math.min(20, Math.floor(TARGET - balance)); // each transfer stays within the 20 HBAR cap
  if (step < 1) break;
  assertWithinCap(step);
  const tx = await transferHbar(client, operatorId.toString(), userId, step, "PAYMENT");
  console.log(`topped up ${step} HBAR: ${tx.url}`);
  await new Promise((r) => setTimeout(r, 4000)); // mirror node lag
  balance = await balanceHbar(userId);
}
console.log(`USER balance now: ${balance} HBAR`);
client.close();
