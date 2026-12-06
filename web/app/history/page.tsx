"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { AgentDecision, LogEntry, UserStats, VerifyResponse } from "@shared/types";
import { api } from "@/lib/api";
import { useFeatures } from "@/lib/features";
import { hcsTopicUrl } from "@/lib/config";
import { inr, recallPurchase, short } from "@/lib/format";
import { NeedAccount } from "@/components/NeedAccount";
import { ApprovalLine, Bubbles, VerdictBadge, RulesBadge, useApproval } from "@/components/DecisionView";
import { TxChip, chipsFor } from "@/components/TxChip";
import { useFriendName } from "@/components/useFriendName";
import { ErrorCard } from "@/components/ErrorCard";
import { CoolOffPanel } from "@/components/CoolOff";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="num mt-1 text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

function VerifyButton({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | VerifyResponse | "error">("idle");
  async function run() {
    setState("busy");
    try { setState(await api.verify(id)); } catch { setState("error"); }
  }
  if (state === "idle" || state === "busy" || state === "error")
    return (
      <button className="btn-ghost px-3 py-1.5 text-xs" disabled={state === "busy"} onClick={run}>
        {state === "busy" ? "Checking HCS…" : state === "error" ? "Retry verify" : "Verify"}
      </button>
    );
  return state.matches ? (
    <span className="inline-flex items-center gap-2 text-xs">
      <span className="font-semibold text-accent">Verified, matches HCS</span>
      <TxChip href={state.hcsUrl} label="HCS message" tone="sky" />
    </span>
  ) : (
    <span className="text-xs font-semibold text-slate-200">Mismatch with HCS</span>
  );
}

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const approvalText = { PENDING: "waiting for approval", APPROVED: "approved", REFUSED: "refused" } as const;

// One compact row; tap to see the reason, the debate, tx links and Verify. Pending approvals poll until answered.
function Item({ d }: { d: AgentDecision }) {
  const friend = useFriendName();
  const { state: approval, outcome } = useApproval(d);
  const meta = recallPurchase(d.requestId);
  const item = d.item ?? meta?.item ?? "Purchase";
  const amt = d.amountInr ?? meta?.amountInr;
  return (
    <details className="rule group">
      <summary className="flex cursor-pointer items-center justify-between gap-3 py-4">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{item} <span className="num text-muted">{amt !== undefined ? inr(amt) : `${d.amountHbar} HBAR`}</span></div>
          <div className="text-xs text-muted">{when(d.createdAt)}{approval ? ` · ${approvalText[approval]}` : ""}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <VerdictBadge decision={d.decision} />
          <svg viewBox="0 0 24 24" className="chev h-4 w-4 text-muted transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
        </div>
      </summary>
      <div className="space-y-4 pb-5">
        <p className="text-sm text-slate-300">{d.finalReason}</p>
        <div className="text-xs text-muted">
          {[d.amountHbar !== undefined ? `${d.amountHbar} HBAR` : "", d.usdcOut !== undefined ? `${d.usdcOut} USDC saved` : ""].filter(Boolean).join(" · ")}
        </div>
        {approval && <ApprovalLine state={approval} outcome={outcome} friend={friend} />}
        <CoolOffPanel d={d} />
        <Bubbles d={d} />
        <div className="flex flex-wrap gap-2">{chipsFor(d)}</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <VerifyButton id={d.requestId} />
          <RulesBadge verified={d.rulesVerified} />
        </div>
      </div>
    </details>
  );
}

function History({ name }: { name: string }) {
  const { wrapped } = useFeatures();
  const [tab, setTab] = useState<"decisions" | "log">("decisions");
  const [stats, setStats] = useState<UserStats | null>(null);
  const [items, setItems] = useState<AgentDecision[]>([]);
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const [s, h] = await Promise.all([api.stats(name), api.history(name)]);
      setStats(s);
      setItems(h);
    } catch (e) { setError((e as Error).message); }
    setLoading(false);
  }, [name]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (tab !== "log" || log) return;
    api.log().then(setLog).catch((e) => setError((e as Error).message));
  }, [tab, log]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">History</h1>
          <p className="mono text-sm text-muted">{name}</p>
        </div>
        <TxChip href={hcsTopicUrl} label="HCS topic" />
      </div>
      {wrapped && <div className="flex gap-4 text-sm"><Link href="/wrapped" className="text-muted underline hover:text-white">Wrapped</Link></div>}

      {stats && (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label="Saved" value={inr(stats.savedTotalInr)} sub={`${stats.savedTotalHbar} HBAR`} />
          <Stat label="USDC saved" value={`${stats.savedTotalUsdc}`} sub="via SaucerSwap" />
          <Stat label="Allowed / blocked" value={`${stats.decisions.ALLOW} / ${stats.decisions.BLOCK_AND_SAVE}`} />
          <Stat label="Needs approval" value={`${stats.decisions.NEEDS_APPROVAL}`} />
        </div>
      )}

      <div className="flex gap-1 rounded-full bg-card p-1 text-sm">
        {([["decisions", "Decisions"], ["log", "Public log"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full px-3 py-2 font-medium ${tab === k ? "bg-white/10" : "text-muted"}`}>{l}</button>
        ))}
      </div>

      {error && <ErrorCard message={error} onRetry={() => { setLog(null); void load(); }} />}

      {tab === "decisions" && (
        <div className="space-y-3">
          {loading && [0, 1, 2].map((i) => <div key={i} className="card h-[68px] animate-pulse" aria-hidden />)}
          {!loading && items.length === 0 && !error && <p className="text-sm text-muted">No decisions yet. Try the shop.</p>}
          {items.map((d) => <Item key={d.requestId} d={d} />)}
        </div>
      )}

      {tab === "log" && (
        <div className="space-y-2">
          <p className="pb-2 text-sm text-slate-300">
            This is everything the public can see on Hedera. Only hashes: no item, no amount, no merchant. Use <b>Verify</b> on a decision to prove its hash matches.
          </p>
          {!log && !error && <div className="card animate-pulse text-sm text-muted">Reading the HCS topic…</div>}
          {log?.map((e) => (
            <div key={e.sequence} className="card py-3 font-mono text-xs">
              <div className="flex justify-between"><span>#{e.sequence}</span><span className="text-muted">{e.consensusTimestamp}</span></div>
              <div className="mt-1 break-all text-muted">request {short(e.commitment.requestId, 8, 6)}</div>
              <div className="break-all text-accent">commitment {e.commitment.commitment}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return <NeedAccount>{(name) => <History name={name} />}</NeedAccount>;
}
