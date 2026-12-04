// Creates the demo accounts (ECDSA). Skips roles already in .env (idempotent).
import { AccountCreateTransaction, Client, Hbar, PrivateKey } from "@hiero-ledger/sdk";
import { hashscanUrl } from "./client.ts";
import { setEnv } from "./envfile.ts";

export const ROLES = [
  { role: "USER", hbar: 100 },
  { role: "SPEND_AGENT", hbar: 5 },
  { role: "SAVE_AGENT", hbar: 5 },
  { role: "SAVINGS", hbar: 1 },
] as const;
export type Role = (typeof ROLES)[number]["role"];

export const roleId = (r: Role) => process.env[`HEDERA_${r}_ID`];
export const roleKeyName = (r: Role) => `HEDERA_${r}_KEY`;

export async function createAccounts(client: Client): Promise<void> {
  for (const { role, hbar } of ROLES) {
    const existing = roleId(role);
    if (existing && process.env[roleKeyName(role)]) {
      console.log(`${role}: already set (${existing}) ${hashscanUrl("account", existing)}`);
      continue;
    }
    const key = PrivateKey.generateECDSA();
    const tx = await new AccountCreateTransaction()
      .setKeyWithoutAlias(key.publicKey)
      .setInitialBalance(new Hbar(hbar))
      .execute(client);
    const accountId = (await tx.getReceipt(client)).accountId!.toString();
    // Save immediately so a later failure never loses a funded account.
    setEnv(`HEDERA_${role}_ID`, accountId);
    setEnv(roleKeyName(role), key.toStringRaw());
    console.log(`${role}: created ${accountId} with ${hbar} HBAR ${hashscanUrl("account", accountId)}`);
  }
}
