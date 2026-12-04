// pnpm hedera:setup -> accounts, one transfer, HCS topic, one commitment. Prints HashScan links.
// Safe to re-run: existing accounts and topic in .env are reused.
import { ROLES, createAccounts } from "./accounts.ts";
import { balanceHbar, getClient, mirrorHas } from "./client.ts";

const { client, operatorId } = getClient();

const need = ROLES.reduce((s, r) => s + r.hbar, 0) + 5; // + fees buffer
const balance = await balanceHbar(operatorId.toString());
console.log(`Operator ${operatorId} balance: ${balance} HBAR`);
if (balance < need && !process.env.HEDERA_USER_ID) {
  console.error(`Operator needs at least ${need} HBAR. Top up at https://portal.hedera.com/faucet and re-run.`);
  process.exit(1);
}

console.log("\n== 1. Accounts ==");
await createAccounts(client);
for (const { role } of ROLES) {
  const id = process.env[`HEDERA_${role}_ID`]!;
  const ok = await mirrorHas(`/accounts/${id}`);
  console.log(`  mirror ${role} ${id}: ${ok ? "confirmed" : "NOT FOUND"}`);
}

client.close();
