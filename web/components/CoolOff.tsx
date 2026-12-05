"use client";
import { useEffect, useState } from "react";
import type { AgentDecision, CoolOff } from "@shared/types";
import { api } from "@/lib/api";
import { TxChip, chipsFor } from "./TxChip";

const left = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 1000));
function clock(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}:${String(sec).padStart(2, "0")}`;
}

// "Buy anyway after cooling-off" for a blocked purchase: a Hedera scheduled payment the user can cancel until it runs.
export function CoolOffPanel({ d }: { d: AgentDecision }) {
  const [c, setC] = useState<CoolOff | undefined>(d.cooloff);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secs, setSecs] = useState(() => (d.cooloff ? left(d.cooloff.executesAt) : 0));

  // Tick every second while waiting; once the time is up, ask the server (mirror node) every 5 s until it ran.
  useEffect(() => {
    if (c?.state !== "WAITING") return;
    const tick = setInterval(() => setSecs(left(c.executesAt)), 1000);
    const poll = setInterval(() => {
      if (left(c.executesAt) === 0) api.cooloff(d.requestId).then(setC).catch(() => undefined);
    }, 5000);
    return () => { clearInterval(tick); clearInterval(poll); };
  }, [c, d.requestId]);

  // Purchases only: trades and other decisions have nothing to schedule.
  if (d.decision !== "BLOCK_AND_SAVE" || d.market || d.swap) return null;

  async function run(fn: () => Promise<CoolOff>) {
    setBusy(true);
    setError("");
    try {
      const next = await fn();
      setC(next);
      setSecs(left(next.executesAt));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const err = error && <p className="text-xs text-rose-300">{error}</p>;
  if (!c)
    return (
      <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
        <p className="text-muted">Still want it? Buy it after a cooling-off. You can cancel any time before it pays.</p>
        {d.amountInr !== undefined && (
          <p className="text-xs text-muted">Your saved ₹{d.amountInr.toLocaleString("en-IN")} stays locked. Buying anyway pays from your wallet.</p>
        )}
        <button className="btn-ghost px-3 py-1.5 text-xs" disabled={busy} onClick={() => run(() => api.cooloffStart(d.requestId))}>
          {busy ? "Scheduling on Hedera…" : "Buy anyway after cooling-off"}
        </button>
        {err}
      </div>
    );

  const schedule = <TxChip href={c.scheduleUrl} label="Hedera schedule" hash={c.scheduleId} tone="sky" />;
  return (
    <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
      {c.state === "WAITING" && (
        <>
          <div>
            {secs > 0 ? <>Cooling off. Pays {c.amountHbar} HBAR in <b className="font-mono">{clock(secs)}</b> unless you cancel.</> : "Time is up. Paying now…"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {schedule}
            {secs > 0 && (
              <button className="btn border border-rose-500/50 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-500/10" disabled={busy} onClick={() => run(() => api.cooloffCancel(d.requestId))}>
                {busy ? "Cancelling…" : "Cancel, I changed my mind"}
              </button>
            )}
          </div>
        </>
      )}
      {c.state === "EXECUTED" && <div className="text-emerald-300">Bought after the cooling-off ✓ Paid {c.amountHbar} HBAR.</div>}
      {c.state === "CANCELLED" && <div className="text-emerald-300">Cancelled. You changed your mind, and nothing was paid ✓</div>}
      {c.state === "FAILED" && <div className="text-amber-300">The payment could not run.</div>}
      {c.note && <div className="text-xs text-muted">{c.note}</div>}
      {c.state !== "WAITING" && <div className="flex flex-wrap gap-2">{schedule}{chipsFor({ txs: c.txs })}</div>}
      {err}
    </div>
  );
}
