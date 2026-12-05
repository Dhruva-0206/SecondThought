// Cooling-off: "buy anyway" for a BLOCK_AND_SAVE purchase, but only after a wait (COOLOFF_SECONDS, default 24 h).
// The payment is a Hedera scheduled transaction that runs at expiry; the user can cancel until then.
// Start and cancel are logged as HCS commitments (ids "<requestId>:cooloff-start" / ":cooloff-cancel", checked by /verify).
import type { CoolOff, TxRef } from "../../shared/types.ts";
import { MAX_HBAR, requireEnv } from "../hedera/client.ts";
import { makeCommitment, submitCommitment } from "../hedera/hcs.ts";
import { ensureUserFunds } from "../hedera/funds.ts";
import { deleteSchedule, schedulePayment, scheduleState, scheduleUrl } from "../hedera/schedule.ts";
import { HttpError } from "../ens/users.ts";
import { promptHash } from "../agents/index.ts";
import { configRulesHash, inrToHbar } from "./config.ts";
import { clients } from "./decide.ts";
import { addOpening, decisionById, decisionsFor, getOpening, patchDecision } from "./store.ts";
import { scheduleScore } from "./score.ts";

const DEFAULT_SECONDS = 86_400;
// Hedera allows a schedule to wait at most 62 days; under a minute is not a cooling-off.
export function cooloffSeconds(env = process.env): number {
  const n = Number(env.COOLOFF_SECONDS || DEFAULT_SECONDS);
  return Number.isFinite(n) && n >= 60 && n <= 62 * 86_400 ? Math.round(n) : DEFAULT_SECONDS;
}

const busy = new Set<string>(); // one start or cancel at a time per request

async function logHcs(requestId: string, event: "COOLOFF_START" | "COOLOFF_CANCEL", amountInr: number): Promise<TxRef> {
  const id = `${requestId}:${event === "COOLOFF_START" ? "cooloff-start" : "cooloff-cancel"}`;
  const o = getOpening(requestId);
  const rulesH = o?.rulesHash ?? configRulesHash();
  const promptH = o?.promptHash ?? promptHash();
  const timestamp = new Date().toISOString();
  const topicId = requireEnv("HEDERA_TOPIC_ID");
  const hcs = await submitCommitment(
    clients().saveClient, topicId,
    makeCommitment({ requestId: id, decision: event, amountInr, rulesHash: rulesH, promptHash: promptH, timestamp }, requireEnv("HEDERA_COMMIT_SALT")),
  );
  addOpening({ requestId: id, decision: event, amountInr, rulesHash: rulesH, promptHash: promptH, timestamp, topicId, hcsSequence: hcs.sequence, hcsUrl: hcs.tx.url });
  return hcs.tx;
}

function save(requestId: string, c: CoolOff): CoolOff {
  patchDecision(requestId, (s) => { s.decision.cooloff = c; scheduleScore(s.ensName); });
  return c;
}

async function locked<T>(requestId: string, fn: () => Promise<T>): Promise<T> {
  if (busy.has(requestId)) throw new HttpError(409, "Already working on this one. Try again in a few seconds.");
  busy.add(requestId);
  try { return await fn(); } finally { busy.delete(requestId); }
}

export function startCoolOff(requestId: string): Promise<CoolOff> {
  return locked(requestId, async () => {
    const d = decisionById(requestId);
    if (!d) throw new HttpError(404, "unknown requestId");
    if (d.decision.decision !== "BLOCK_AND_SAVE" || d.kind !== "PURCHASE") throw new HttpError(400, "Only a blocked purchase can be bought after a cooling-off.");
    if (d.decision.cooloff) return d.decision.cooloff; // one per purchase

    const full = inrToHbar(d.amountInr);
    const amountHbar = Math.min(full, MAX_HBAR); // keep the 20 HBAR demo cap
    await ensureUserFunds(); // the schedule pays from USER later, so fund it now
    const executesAt = new Date(Date.now() + cooloffSeconds() * 1000);
    const { scheduleId, tx } = await schedulePayment(
      clients().userClient, requireEnv("HEDERA_USER_ID"), requireEnv("HEDERA_OPERATOR_ID"), amountHbar, executesAt,
      `SecondThought cooling-off ${requestId.slice(0, 8)}`,
    );
    // Store the schedule before the HCS write: the payment is already on the network.
    const c = save(requestId, {
      scheduleId, scheduleUrl: scheduleUrl(scheduleId), executesAt: executesAt.toISOString(), amountHbar, state: "WAITING", txs: [tx],
      ...(full > amountHbar ? { note: `Demo cap: pays ${amountHbar} HBAR of the full ${full} HBAR.` } : {}),
    });
    try {
      c.txs.push(await logHcs(requestId, "COOLOFF_START", d.amountInr));
    } catch (e) {
      console.error(`cooling-off HCS start failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
    }
    return save(requestId, c);
  });
}

// Reads the schedule from the mirror node and records the payment once it ran.
export async function refreshCoolOff(requestId: string): Promise<CoolOff | undefined> {
  const d = decisionById(requestId);
  const c = d?.decision.cooloff;
  if (!c || c.state !== "WAITING") return c;
  const s = await scheduleState(c.scheduleId);
  if (!s || s.state === "WAITING") return c;
  if (s.state === "CANCELLED") return save(requestId, { ...c, state: "CANCELLED" });
  return save(requestId, {
    ...c,
    state: s.ok ? "EXECUTED" : "FAILED",
    txs: s.tx ? [...c.txs, s.tx] : c.txs,
    ...(s.ok ? {} : { note: `The scheduled payment ran but failed (${s.result}).` }),
  });
}

export function cancelCoolOff(requestId: string): Promise<CoolOff> {
  return locked(requestId, async () => {
    const d = decisionById(requestId);
    if (!d?.decision.cooloff) throw new HttpError(404, "No cooling-off for this purchase.");
    const c = await refreshCoolOff(requestId);
    if (!c || c.state !== "WAITING") throw new HttpError(409, `Too late to cancel: the cooling-off is ${c?.state.toLowerCase()}.`);
    if (Date.now() >= Date.parse(c.executesAt)) throw new HttpError(409, "Too late to cancel: the payment is running now.");
    const del = await deleteSchedule(clients().userClient, c.scheduleId);
    const next = save(requestId, { ...c, state: "CANCELLED", txs: [...c.txs, del] });
    try {
      next.txs.push(await logHcs(requestId, "COOLOFF_CANCEL", d.amountInr));
    } catch (e) {
      console.error(`cooling-off HCS cancel failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
    }
    return save(requestId, next);
  });
}

// Called by /history so a finished wait shows up without the user keeping the page open.
export async function refreshDueCoolOffs(ensName: string): Promise<void> {
  const due = decisionsFor(ensName).filter((d) => d.decision.cooloff?.state === "WAITING" && Date.now() >= Date.parse(d.decision.cooloff.executesAt));
  for (const d of due) await refreshCoolOff(d.decision.requestId).catch(() => undefined);
}
