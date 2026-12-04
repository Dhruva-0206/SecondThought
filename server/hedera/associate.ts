// pnpm hedera:associate -> associates SAVINGS with USDC (0.0.5449). Idempotent.
import { TokenAssociateTransaction } from "@hiero-ledger/sdk";
import { clientFor, hashscanUrl, mirrorHas, requireEnv } from "./client.ts";

export const USDC_TOKEN_ID = "0.0.5449";

export async function isAssociated(accountId: string, tokenId: string): Promise<boolean> {
  const res = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`);
  if (!res.ok) return false;
  return ((await res.json()) as { tokens: unknown[] }).tokens.length > 0;
}

export async function associateSavings(tokenId = USDC_TOKEN_ID): Promise<void> {
  const savingsId = requireEnv("HEDERA_SAVINGS_ID");
  if (await isAssociated(savingsId, tokenId)) {
    console.log(`SAVINGS ${savingsId} already associated with ${tokenId}`);
    return;
  }
  const client = clientFor("SAVINGS"); // the account itself must sign
  const resp = await new TokenAssociateTransaction().setAccountId(savingsId).setTokenIds([tokenId]).execute(client);
  await resp.getReceipt(client);
  client.close();
  const id = resp.transactionId.toString().replace("@", "-").replace(/\.(\d+)$/, "-$1");
  console.log(`SAVINGS associated with ${tokenId}: ${hashscanUrl("transaction", id)}`);
  console.log(`  mirror: ${(await mirrorHas(`/accounts/${savingsId}/tokens?token.id=${tokenId}`)) ? "confirmed" : "NOT FOUND"}`);
}

if (process.argv[1]?.endsWith("associate.ts")) await associateSavings();
