// Cooling-off payments as Hedera scheduled transactions (HIP-423, wait_for_expiry).
// The USER client creates the schedule and so signs the inner transfer; the network runs it at expiry unless it is deleted.
// Admin key = USER key, so only the user can cancel (ScheduleDelete).
import { Client, Hbar, ScheduleCreateTransaction, ScheduleDeleteTransaction, ScheduleId, Timestamp, TransferTransaction } from "@hiero-ledger/sdk";
import { assertWithinCap, ecdsaKey, hashscanUrl, requireEnv } from "./client.ts";
import { mirrorTxId } from "./transfer.ts";
import type { TxRef } from "./types.ts";

const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
export const scheduleUrl = (id: string) => `https://hashscan.io/testnet/schedule/${id}`;

export async function schedulePayment(
  userClient: Client,
  from: string,
  to: string,
  amountHbar: number,
  executesAt: Date,
  memo: string,
): Promise<{ scheduleId: string; tx: TxRef }> {
  assertWithinCap(amountHbar);
  const transfer = new TransferTransaction().addHbarTransfer(from, new Hbar(-amountHbar)).addHbarTransfer(to, new Hbar(amountHbar));
  const resp = await new ScheduleCreateTransaction()
    .setScheduledTransaction(transfer)
    .setScheduleMemo(memo.slice(0, 100))
    .setAdminKey(ecdsaKey(requireEnv("HEDERA_USER_KEY")).publicKey)
    .setExpirationTime(Timestamp.fromDate(executesAt))
    .setWaitForExpiry(true)
    .execute(userClient);
  const receipt = await resp.getReceipt(userClient);
  const scheduleId = receipt.scheduleId!.toString();
  const txId = mirrorTxId(resp.transactionId);
  return { scheduleId, tx: { chain: "hedera-testnet", kind: "SCHEDULE", txId, url: hashscanUrl("transaction", txId) } };
}

export async function deleteSchedule(userClient: Client, scheduleId: string): Promise<TxRef> {
  const resp = await new ScheduleDeleteTransaction().setScheduleId(ScheduleId.fromString(scheduleId)).execute(userClient);
  await resp.getReceipt(userClient);
  const txId = mirrorTxId(resp.transactionId);
  return { chain: "hedera-testnet", kind: "SCHEDULE", txId, url: hashscanUrl("transaction", txId) };
}

// State from the mirror node. "EXECUTED" carries the payment transaction and whether it succeeded.
export async function scheduleState(
  scheduleId: string,
): Promise<{ state: "WAITING" } | { state: "CANCELLED" } | { state: "EXECUTED"; ok: boolean; result: string; tx?: TxRef } | undefined> {
  const res = await fetch(`${MIRROR}/schedules/${scheduleId}`);
  if (!res.ok) return undefined; // not on the mirror node yet
  const s = (await res.json()) as { deleted: boolean; executed_timestamp: string | null };
  if (s.deleted) return { state: "CANCELLED" };
  if (!s.executed_timestamp) return { state: "WAITING" };
  const t = await fetch(`${MIRROR}/transactions?timestamp=${s.executed_timestamp}`).then((r) => (r.ok ? r.json() : undefined)) as
    | { transactions: { transaction_id: string; result: string }[] }
    | undefined;
  const pay = t?.transactions[0];
  if (!pay) return { state: "EXECUTED", ok: true, result: "UNKNOWN" };
  return {
    state: "EXECUTED",
    ok: pay.result === "SUCCESS",
    result: pay.result,
    // The scheduled payment shares the ScheduleCreate transaction id (plus a "scheduled" flag), so link it by consensus timestamp.
    tx: { chain: "hedera-testnet", kind: "PAYMENT", txId: `${pay.transaction_id}?scheduled`, url: hashscanUrl("transaction", s.executed_timestamp) },
  };
}
