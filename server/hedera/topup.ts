// pnpm hedera:topup -> operator refills USER to 100 HBAR (in steps of at most 20 HBAR).
import { balanceHbar, requireEnv } from "./client.ts";
import { topUpUser } from "./funds.ts";

const { before, txs } = await topUpUser();
console.log(`USER balance was ${before} HBAR`);
for (const t of txs) console.log(`topped up: ${t.url}`);
await new Promise((r) => setTimeout(r, 4000)); // mirror node lag
console.log(`USER balance now: ${await balanceHbar(requireEnv("HEDERA_USER_ID"))} HBAR`);
