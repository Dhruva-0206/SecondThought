// One HBAR transfer. Returns a TxRef (contract v2 shape) with a HashScan link.
import { Client, Hbar, TransactionId, TransferTransaction } from "@hiero-ledger/sdk";
import { assertWithinCap, hashscanUrl } from "./client.ts";
import type { TxRef } from "./types.ts";

// HashScan and the mirror node use 0.0.x-seconds-nanos instead of 0.0.x@seconds.nanos.
export const mirrorTxId = (id: TransactionId | string) =>
  id.toString().replace("@", "-").replace(/\.(\d+)$/, "-$1");

export async function transferHbar(
  client: Client,
  from: string,
  to: string,
  amountHbar: number,
  kind: TxRef["kind"],
): Promise<TxRef> {
  assertWithinCap(amountHbar);
  // The operator pays the fee and signs for `from` only when from is the operator.
  // For other senders pass a client whose operator is that account (see setup.ts).
  const resp = await new TransferTransaction()
    .addHbarTransfer(from, new Hbar(-amountHbar))
    .addHbarTransfer(to, new Hbar(amountHbar))
    .execute(client);
  await resp.getReceipt(client);
  const txId = mirrorTxId(resp.transactionId);
  return { chain: "hedera-testnet", kind, txId, url: hashscanUrl("transaction", txId) };
}
