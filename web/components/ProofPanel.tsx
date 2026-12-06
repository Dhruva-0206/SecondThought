"use client";
import { useState } from "react";
import type { AgentDecision, VerifyResponse } from "@shared/types";
import { api } from "@/lib/api";
import { API, ensRecordsUrl, hcsTopicUrl } from "@/lib/config";
import { TxChip } from "./TxChip";

// One tap for a judge: every on-chain trace of this decision, plus a live re-check of the HCS commitment.
export function ProofPanel({ d, user }: { d: AgentDecision; user: string }) {
  const [v, setV] = useState<VerifyResponse | "error" | null>(null);
  const ens = ensRecordsUrl(user);
  const moves = [...d.txs, ...(d.outcome?.txs ?? []), ...(d.cooloff?.txs ?? [])].filter((t) => t.kind !== "HCS");
  return (
    <details className="rule">
      <summary className="flex cursor-pointer items-center justify-between py-4 text-sm font-medium">
        Proof
        <svg viewBox="0 0 24 24" className="chev h-4 w-4 text-muted transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
      </summary>
      <div className="space-y-4 pb-5">
        <div className="flex flex-wrap gap-2">
          <TxChip href={v && v !== "error" ? v.hcsUrl : hcsTopicUrl} label={`Hedera HCS${d.hcsSequence ? ` #${d.hcsSequence}` : ""}`} />
          <TxChip href={ens} label="Rules on ENS" />
          {moves.map((t) => <TxChip key={t.txId} href={t.url} label={t.kind === "ENS" ? "ENS record" : t.kind.toLowerCase()} />)}
          <TxChip href={`${API}/verify/${d.requestId}`} label="verify JSON" />
        </div>
        <button className="btn-ghost min-h-9 px-4 py-1.5 text-xs" onClick={() => api.verify(d.requestId).then(setV).catch(() => setV("error"))}>
          Recompute the hash now
        </button>
        {v === "error" && <div className="text-xs text-slate-300">Could not verify right now.</div>}
        {v && v !== "error" && (
          <div className={`text-xs ${v.matches ? "text-accent" : "text-white"}`}>
            {v.matches ? "The hash on Hedera matches this decision." : "The hash does not match."}
          </div>
        )}
        {d.rulesVerified !== undefined && <div className="text-xs text-muted">Rules hash on ENS {d.rulesVerified ? "matches" : "does NOT match"} the rules the agents used.</div>}
      </div>
    </details>
  );
}
