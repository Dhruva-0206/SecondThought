"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { AgentDecision, ApprovalOutcome, ApprovalState, Decision } from "@shared/types";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { chipsFor } from "./TxChip";
import { useFriendName } from "./useFriendName";
import { useScrollIntoView } from "./Thinking";
import { NextStep } from "./NextStep";
import { CoolOffPanel } from "./CoolOff";
import { useUser } from "./Providers";
import { ProofPanel } from "./ProofPanel";
import { SpeakDecision } from "./Voice";
import { Stamp } from "./Stamp";
import { Check, FutureYou } from "./Motion";

export const verdictStyle: Record<Decision, { label: string }> = {
  ALLOW: { label: "Allowed" },
  BLOCK_AND_SAVE: { label: "Blocked" },
  NEEDS_APPROVAL: { label: "Ask a friend" },
};

export function VerdictBadge({ decision }: { decision: Decision }) {
  return <Stamp decision={decision} small />;
}

// Details live behind a tap: one line on top, the rest on demand.
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="rule group">
      <summary className="flex cursor-pointer items-center justify-between py-4 text-sm font-medium">
        {title}
        <svg viewBox="0 0 24 24" className="chev h-4 w-4 text-muted transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
      </summary>
      <div className="space-y-4 pb-5">{children}</div>
    </details>
  );
}

export function Bubbles({ d }: { d: AgentDecision }) {
  const rows: [string, string | undefined, boolean][] = [
    ["Spend agent, wants it", d.spendAgentSays, false],
    ["Save agent, protects you", d.saveAgentSays, true],
    ["Future you, at 60", d.futureYouSays, false],
  ];
  return (
    <div className="space-y-4">
      {rows.filter(([, t]) => t).map(([who, text, accent]) => (
        <div key={who} className={`border-l-2 pl-4 ${accent ? "border-accent" : "border-line"}`}>
          <div className="label">{who}</div>
          <p className="mt-1 text-sm leading-relaxed text-slate-200">{text}</p>
        </div>
      ))}
    </div>
  );
}

// Polls /approval every 3 s while PENDING so the card updates when the friend answers on ENS.
export function useApproval(d: AgentDecision): { state?: ApprovalState; outcome?: ApprovalOutcome } {
  const [res, setRes] = useState<{ state?: ApprovalState; outcome?: ApprovalOutcome }>(
    d.decision === "NEEDS_APPROVAL" ? { state: d.approval ?? "PENDING", outcome: d.outcome } : {},
  );
  useEffect(() => {
    if (d.decision !== "NEEDS_APPROVAL") return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const r = await api.approval(d.requestId);
        if (!stop) setRes({ state: r.state, outcome: r.outcome });
        // Done once the friend refused, or the server paid/swapped (the first APPROVED poll executes and takes a few seconds).
        if (r.state === "REFUSED" || (r.state === "APPROVED" && r.outcome?.result === "EXECUTED")) return;
      } catch { /* keep trying */ }
      if (!stop) timer = setTimeout(tick, 3000);
    };
    timer = setTimeout(tick, 3000);
    return () => { stop = true; clearTimeout(timer); };
  }, [d.requestId, d.decision]);
  return res;
}

export function ApprovalLine({ state, outcome, friend = "your friend" }: { state: ApprovalState; outcome?: ApprovalOutcome; friend?: string }) {
  if (state === "PENDING")
    return (
      <div className="flex items-center gap-3 text-sm text-slate-200">
        <span className="pulse-soft h-2.5 w-2.5 rounded-full bg-white" /> Waiting for {friend} to answer on ENS
      </div>
    );
  if (state === "REFUSED") return <p className="border-l-2 border-white pl-4 text-sm">Refused by {friend} on ENS. Nothing moved.</p>;
  if (!outcome)
    return (
      <div className="flex items-center gap-3 text-sm text-accent">
        <span className="pulse-soft h-2.5 w-2.5 rounded-full bg-accent" /> Approved by {friend}. Paying now
      </div>
    );
  if (outcome.result === "FAILED") return <p className="border-l-2 border-white pl-4 text-sm">Approved by {friend}, but it could not be executed. {outcome.note}</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-accent">
        <Check /> <span>Approved by {friend} → {outcome.amountHbar !== undefined ? "paid" : "swapped"}</span>
      </div>
      {outcome.note && <div className="text-xs text-muted">{outcome.note}</div>}
      <div className="flex flex-wrap gap-2">{chipsFor({ txs: outcome.txs })}</div>
    </div>
  );
}

export function RulesBadge({ verified }: { verified?: boolean }) {
  if (verified === undefined) return null;
  return <span className="text-xs text-muted">{verified ? "Rules verified on ENS" : "Rules NOT verified"}</span>;
}

// One quiet line: what moved.
export function Amounts({ d }: { d: AgentDecision }) {
  const under: string[] = [];
  if (d.amountHbar !== undefined) under.push(`${d.amountHbar} HBAR`);
  if (d.usdcOut !== undefined) under.push(`${d.usdcOut} USDC saved`);
  return (
    <div>
      {d.amountInr !== undefined && <div className="num text-4xl font-semibold">{inr(d.amountInr)}</div>}
      {under.length > 0 && <div className="num mt-1 text-xs text-muted">{under.join("  ·  ")}</div>}
    </div>
  );
}

export function DecisionView({ d }: { d: AgentDecision }) {
  const { state: approval, outcome } = useApproval(d);
  const friend = useFriendName();
  const { name } = useUser();
  const ref = useScrollIntoView<HTMLDivElement>();
  return (
    <div ref={ref} className="scroll-mt-20 space-y-6 pb-2">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {d.item && <div className="mb-1 truncate text-sm text-muted">{d.item}</div>}
          <Amounts d={d} />
        </div>
        <Stamp decision={d.decision} />
      </div>
      <p className="text-lg leading-snug text-slate-100">{d.finalReason}</p>
      {d.futureValue !== undefined && d.amountInr !== undefined && <FutureYou amount={d.amountInr} value={d.futureValue} delay={350} />}
      {approval && <ApprovalLine state={approval} outcome={outcome} friend={friend} />}
      {approval === "PENDING" && name && <NextStep user={name} friend={friend} requestId={d.requestId} />}
      {d.swap?.error && <p className="border-l-2 border-white pl-4 text-sm">Swap did not run: {d.swap.error}</p>}
      {d.swap?.capped && <div className="text-xs text-muted">Demo cap: the swap was limited to {d.swap.amountInEth} ETH.</div>}
      {d.swap && !d.swap.error && <div className="num text-xs text-muted">Quote {d.swap.quoteOut} {d.swap.tokenOut}, minimum {d.swap.minOut} (2% slippage), received {d.swap.actualOut}.</div>}
      <div className="flex flex-wrap gap-2">{chipsFor(d)}</div>
      <CoolOffPanel d={d} />
      <SpeakDecision d={d} />
      <div>
        <Disclosure title="Why?"><Bubbles d={d} /><RulesBadge verified={d.rulesVerified} /></Disclosure>
        {name && <ProofPanel d={d} user={name} />}
      </div>
    </div>
  );
}
