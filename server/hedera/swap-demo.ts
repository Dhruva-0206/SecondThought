// pnpm hedera:swap [hbar]  -> one real SaucerSwap swap USER -> SAVINGS (default 1 HBAR), with before/after USDC.
import { clientFor, requireEnv, tokenBalance } from "./client.ts";
import { USDC_TOKEN_ID } from "./associate.ts";
import { swapHbarForUsdc } from "./saucerswap.ts";

const hbar = Number(process.argv[2] ?? 1);
const savings = requireEnv("HEDERA_SAVINGS_ID");
const before = await tokenBalance(savings, USDC_TOKEN_ID, 6);
const client = clientFor("USER");
const r = await swapHbarForUsdc(client, hbar);
client.close();
await new Promise((x) => setTimeout(x, 5000)); // mirror node lag
const after = await tokenBalance(savings, USDC_TOKEN_ID, 6);
console.log(`swap ${hbar} HBAR -> USDC: quote ${r.quoteUsdc}, min ${r.minUsdc}, actual ${r.actualUsdc ?? "?"}`);
console.log(`SAVINGS USDC before ${before}, after ${after}`);
console.log(r.tx.url);
