// pnpm hedera:setup -> accounts, one transfer, HCS topic, one commitment. Prints HashScan links.
// Safe to re-run: existing accounts and topic in .env are reused.
import { ROLES, createAccounts } from "./accounts.ts";
import { randomBytes } from "node:crypto";
import { createTopic, makeCommitment, sha256, submitCommitment } from "./hcs.ts";
import { setEnv } from "./envfile.ts";
import { transferHbar } from "./transfer.ts";
import { associateSavings } from "./associate.ts";
import { balanceHbar, clientFor, getClient, hashscanUrl, mirrorHas } from "./client.ts";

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


console.log("\n== 1b. Associate SAVINGS with USDC ==");
await associateSavings();

console.log("\n== 2. Transfer: 1 HBAR USER -> SAVINGS ==");
if (process.env.HEDERA_DEMO_TRANSFER_TX) {
  console.log(`  already done: ${hashscanUrl("transaction", process.env.HEDERA_DEMO_TRANSFER_TX)}`);
} else {
  const userClient = clientFor("USER");
  const tx = await transferHbar(userClient, process.env.HEDERA_USER_ID!, process.env.HEDERA_SAVINGS_ID!, 1, "SAVINGS");
  userClient.close();
  setEnv("HEDERA_DEMO_TRANSFER_TX", tx.txId);
  console.log(`  ${tx.url}`);
  console.log(`  mirror: ${(await mirrorHas(`/transactions/${tx.txId}`)) ? "confirmed" : "NOT FOUND"}`);
}

console.log("\n== 3. HCS topic (submit key = SAVE_AGENT) ==");
if (!process.env.HEDERA_TOPIC_ID) setEnv("HEDERA_TOPIC_ID", await createTopic(client));
const topicId = process.env.HEDERA_TOPIC_ID!;
console.log(`  ${hashscanUrl("topic", topicId)}`);
console.log(`  mirror: ${(await mirrorHas(`/topics/${topicId}`)) ? "confirmed" : "NOT FOUND"}`);

console.log("\n== 4. One hashed commitment (demo-1, BLOCK_AND_SAVE) ==");
if (process.env.HEDERA_DEMO_HCS_SEQ) {
  console.log(`  already done: sequence ${process.env.HEDERA_DEMO_HCS_SEQ}`);
} else {
  if (!process.env.HEDERA_COMMIT_SALT) setEnv("HEDERA_COMMIT_SALT", randomBytes(16).toString("hex"));
  const msg = makeCommitment(
    {
      requestId: "demo-1",
      decision: "BLOCK_AND_SAVE",
      amountInr: 600,
      rulesHash: sha256("demo-rules"),
      promptHash: sha256("demo-prompt"),
      timestamp: new Date().toISOString(),
    },
    process.env.HEDERA_COMMIT_SALT!,
  );
  const saveClient = clientFor("SAVE_AGENT");
  const { tx, sequence } = await submitCommitment(saveClient, topicId, msg);
  saveClient.close();
  setEnv("HEDERA_DEMO_HCS_SEQ", String(sequence));
  console.log(`  message ${JSON.stringify(msg)}`);
  console.log(`  tx: ${tx.url}`);
  console.log(`  topic message #${sequence}: https://hashscan.io/testnet/topic/${topicId}`);
  console.log(`  mirror: ${(await mirrorHas(`/topics/${topicId}/messages/${sequence}`)) ? "confirmed" : "NOT FOUND"}`);
}

client.close();
