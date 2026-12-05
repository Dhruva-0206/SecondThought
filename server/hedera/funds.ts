// Keeps the demo USER account funded: the operator refills it in transfers of at most 20 HBAR (the payment cap).
import { assertWithinCap, balanceHbar, getClient, MAX_HBAR, requireEnv } from "./client.ts";
import { transferHbar } from "./transfer.ts";
import type { TxRef } from "./types.ts";

export const TOPUP_TARGET = 100;
export const TOPUP_BELOW = 30;

// The transfers that bring `balance` up to `target`, each within the cap.
export function topUpSteps(balance: number, target = TOPUP_TARGET): number[] {
  const steps: number[] = [];
  let missing = Math.floor(target - balance);
  while (missing >= 1) {
    const step = Math.min(MAX_HBAR, missing);
    steps.push(step);
    missing -= step;
  }
  return steps;
}

export async function topUpUser(target = TOPUP_TARGET): Promise<{ before: number; txs: TxRef[] }> {
  const userId = requireEnv("HEDERA_USER_ID");
  const before = await balanceHbar(userId);
  const { client, operatorId } = getClient();
  const txs: TxRef[] = [];
  try {
    for (const step of topUpSteps(before, target)) {
      assertWithinCap(step);
      txs.push(await transferHbar(client, operatorId.toString(), userId, step, "PAYMENT"));
    }
  } finally {
    client.close();
  }
  return { before, txs };
}

// Before a USER payment: if the balance is under 30 HBAR, top up once. Concurrent callers share one top-up.
// A failure is logged, not thrown: the payment itself then reports the real error.
let running: Promise<void> | undefined;
export function ensureUserFunds(): Promise<void> {
  running ??= (async () => {
    try {
      if ((await balanceHbar(requireEnv("HEDERA_USER_ID"))) >= TOPUP_BELOW) return;
      const { before, txs } = await topUpUser();
      console.log(`auto top-up: USER had ${before} HBAR, sent ${txs.length} transfer(s) from the operator`);
    } catch (e) {
      console.error(`auto top-up failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
    } finally {
      running = undefined;
    }
  })();
  return running;
}
