"use client";
import { useEffect, useState } from "react";
import type { AgentDecision, ApprovalState, Decision } from "@shared/types";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { chipsFor } from "./TxChip";

export const verdictStyle: Record<Decision, { label: string; cls: string }> = {
  ALLOW: { label: "Allowed", cls: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" },
  BLOCK_AND_SAVE: { label: "Blocked, saved instead", cls: "border-amber-500/50 bg-amber-500/10 text-amber-300" },
  NEEDS_APPROVAL: { label: "Needs approval", cls: "border-sky-500/50 bg-sky-500/10 text-sky-300" },
};

export function VerdictBadge({ decision }: { decision: Decision }) {
  const v = verdictStyle[decision];
  return <span className={`inline-block rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${v.cls}`}>{v.label}</span>;
}

export function Bubbles({ d }: { d: AgentDecision }) {
  return (
    <div className="space-y-3">
      <div className="flex">
        <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-rose-500/30 bg-rose-500/10 px-4 py-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-rose-300">Spend agent · wants it</div>
          <p className="text-sm leading-relaxed">{d.spendAgentSays}</p>
        </div>
      </div>
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-tr-sm border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">Save agent · protects you</div>
          <p className="text-sm leading-relaxed">{d.saveAgentSays}</p>
        </div>
      </div>
    </div>
  );
}

// Polls /approval every 3 s while PENDING so the card updates when the friend answers on ENS.
export function useApproval(d: AgentDecision): ApprovalState | undefined {
  const [state, setState] = useState<ApprovalState | undefined>(d.decision === "NEEDS_APPROVAL" ? d.approval ?? "PENDING" : undefined);
  useEffect(() => {
    if (d.decision !== "NEEDS_APPROVAL") return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await api.approval(d.requestId);
        if (!stop) setState(r.state);
        if (r.state !== "PENDING") return;
      } catch { /* keep trying */ }
      if (!stop) timer = setTimeout(tick, 3000);
    };
    let timer = setTimeout(tick, 3000);
    return () => { stop = true; clearTimeout(timer); };
  }, [d.requestId, d.decision]);
  return state;
}

export function ApprovalLine({ state }: { state: ApprovalState }) {
  if (state === "PENDING")
    return (
      <div className="flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-sm text-sky-200">
        <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" /> Waiting for your friend to answer on ENS…
      </div>
    );
  return state === "APPROVED" ? (
    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">Your friend approved this on ENS ✓</div>
  ) : (
    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">Your friend refused this on ENS ✗</div>
  );
}

export function RulesBadge({ verified }: { verified?: boolean }) {
  if (verified === undefined) return null;
  return verified ? (
    <span className="rounded-full border border-emerald-500/40 px-2.5 py-1 text-xs text-emerald-300">Rules verified on ENS ✓</span>
  ) : (
    <span className="rounded-full border border-rose-500/40 px-2.5 py-1 text-xs text-rose-300">Rules NOT verified</span>
  );
}

export function Amounts({ d }: { d: AgentDecision }) {
  const under: string[] = [];
  if (d.amountHbar !== undefined) under.push(`${d.amountHbar} HBAR`);
  if (d.usdcOut !== undefined) under.push(`${d.usdcOut} USDC saved`);
  return (
    <div>
      {d.amountInr !== undefined && <div className="text-2xl font-bold">{inr(d.amountInr)}</div>}
      {under.length > 0 && <div className="text-xs text-muted">{under.join(" · ")}</div>}
    </div>
  );
}

export function DecisionView({ d }: { d: AgentDecision }) {
  const approval = useApproval(d);
  return (
    <div className="space-y-4">
      <Bubbles d={d} />
      <div className="card space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            {d.item && <div className="mb-1 text-sm text-muted">{d.item}</div>}
            <Amounts d={d} />
          </div>
          <VerdictBadge decision={d.decision} />
        </div>
        <p className="text-sm">{d.finalReason}</p>
        {approval && <ApprovalLine state={approval} />}
        {d.swap?.error && <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">Swap did not run: {d.swap.error}</div>}
        {d.swap?.capped && <div className="text-xs text-muted">Demo cap: the swap was limited to {d.swap.amountInEth} ETH.</div>}
        {d.swap && !d.swap.error && <div className="text-xs text-muted">Quote {d.swap.quoteOut} {d.swap.tokenOut}, minimum {d.swap.minOut} (2% slippage), received {d.swap.actualOut}.</div>}
        <div className="flex flex-wrap gap-2">{chipsFor(d)}</div>
        <RulesBadge verified={d.rulesVerified} />
      </div>
    </div>
  );
}
