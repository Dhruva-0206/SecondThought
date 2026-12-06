"use client";
import { useEffect, useRef, useState } from "react";
import type { AgentDecision, CoolOff } from "@shared/types";
import { api } from "@/lib/api";
import { TxChip, chipsFor } from "./TxChip";

const left = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 1000));
function clock(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}:${String(sec).padStart(2, "0")}`;
}

// The ring empties as the wait runs out. The full length is the longest wait seen on this page.
// shortcut: after a reload mid-wait the ring starts full again; store startedAt on the server if that matters.
function Ring({ secs, total }: { secs: number; total: number }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="#1f252d" strokeWidth="5" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#34d399" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, secs / total))} style={{ transition: "stroke-dashoffset 1s linear" }} />
      </svg>
      <div className="num absolute inset-0 flex items-center justify-center text-xl font-semibold">{clock(secs)}</div>
    </div>
  );
}

// "Buy anyway after cooling-off" for a blocked purchase: a Hedera scheduled payment the user can cancel until it runs.
export function CoolOffPanel({ d }: { d: AgentDecision }) {
  const [c, setC] = useState<CoolOff | undefined>(d.cooloff);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secs, setSecs] = useState(() => (d.cooloff ? left(d.cooloff.executesAt) : 0));
  const total = useRef(1);
  total.current = Math.max(total.current, secs);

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

  const err = error && <p className="text-xs text-slate-300">{error}</p>;
  if (!c)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Still want it? Buy it after a cooling-off and cancel any time before it pays.
          {d.amountInr !== undefined && <> Your saved <span className="num">₹{d.amountInr.toLocaleString("en-IN")}</span> stays locked.</>}
        </p>
        <button className="btn-ghost" disabled={busy} onClick={() => run(() => api.cooloffStart(d.requestId))}>
          {busy ? "Scheduling on Hedera" : "Buy anyway after cooling-off"}
        </button>
        {err}
      </div>
    );

  const schedule = <TxChip href={c.scheduleUrl} label="Hedera schedule" hash={c.scheduleId} />;
  return (
    <div className="space-y-4">
      {c.state === "WAITING" && (
        <>
          <div className="flex items-center gap-5">
            <Ring secs={secs} total={total.current} />
            <div className="space-y-3 text-sm">
              <div>{secs > 0 ? <>Cooling off. Pays <span className="num">{c.amountHbar}</span> HBAR unless you cancel.</> : "Time is up. Paying now"}</div>
              {secs > 0 && (
                <button className="btn-ghost min-h-9 px-4 py-1.5 text-xs" disabled={busy} onClick={() => run(() => api.cooloffCancel(d.requestId))}>
                  {busy ? "Cancelling" : "Cancel, I changed my mind"}
                </button>
              )}
            </div>
          </div>
          {schedule}
        </>
      )}
      {c.state === "EXECUTED" && <div className="text-sm text-accent">Bought after the cooling-off. Paid <span className="num">{c.amountHbar}</span> HBAR.</div>}
      {c.state === "CANCELLED" && <div className="text-sm text-accent">Cancelled. You changed your mind, and nothing was paid.</div>}
      {c.state === "FAILED" && <div className="text-sm text-slate-300">The payment could not run.</div>}
      {c.note && <div className="text-xs text-muted">{c.note}</div>}
      {c.state !== "WAITING" && <div className="flex flex-wrap gap-2">{schedule}{chipsFor({ txs: c.txs })}</div>}
      {err}
    </div>
  );
}
