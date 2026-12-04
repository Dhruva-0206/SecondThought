// Hedera testnet client built from .env. Never logs key values.
import { existsSync } from "node:fs";
import { AccountId, Client, PrivateKey } from "@hiero-ledger/sdk";

export const ENV_PATH = ".env";
if (existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in .env. Fill it in (see .env.example).`);
  return v;
}

// HEX-encoded ECDSA private key, with or without a leading 0x.
export function ecdsaKey(hex: string): PrivateKey {
  return PrivateKey.fromStringECDSA(hex.replace(/^0x/, ""));
}

export function hashscanUrl(kind: "account" | "transaction" | "topic", id: string): string {
  return `https://hashscan.io/testnet/${kind}/${id}`;
}

export function getClient(): { client: Client; operatorId: AccountId; operatorKey: PrivateKey } {
  const network = process.env.HEDERA_NETWORK ?? "testnet";
  if (network !== "testnet") throw new Error(`HEDERA_NETWORK must be "testnet", got "${network}".`);
  const operatorId = AccountId.fromString(requireEnv("HEDERA_OPERATOR_ID"));
  const operatorKey = ecdsaKey(requireEnv("HEDERA_OPERATOR_KEY"));
  const client = Client.forTestnet().setOperator(operatorId, operatorKey);
  return { client, operatorId, operatorKey };
}

// Mirror node check: returns true when the mirror node knows the item.
const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
export async function mirrorHas(path: string, tries = 10): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(`${MIRROR}${path}`);
    if (res.ok) return true;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

// HBAR balance from the mirror node (AccountBalanceQuery is deprecated in the SDK).
export async function balanceHbar(accountId: string): Promise<number> {
  const res = await fetch(`${MIRROR}/accounts/${accountId}`);
  if (!res.ok) throw new Error(`Mirror node: account ${accountId} not found (${res.status}).`);
  const body = (await res.json()) as { balance: { balance: number } };
  return body.balance.balance / 1e8; // tinybars -> HBAR
}

// Client that signs and pays as one of our demo accounts (HEDERA_<ROLE>_ID / _KEY in .env).
export function clientFor(role: string): Client {
  return Client.forTestnet().setOperator(
    AccountId.fromString(requireEnv(`HEDERA_${role}_ID`)),
    ecdsaKey(requireEnv(`HEDERA_${role}_KEY`)),
  );
}
