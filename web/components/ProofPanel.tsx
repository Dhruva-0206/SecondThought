"use client";
import { useState } from "react";
import type { AgentDecision, VerifyResponse } from "@shared/types";
import { api } from "@/lib/api";
import { API, hcsTopicUrl } from "@/lib/config";
import { TxChip } from "./TxChip";

// One tap for a judge: every on-chain trace of this decision, plus a live re-check of the HCS commitment.
export function ProofPanel({ d, user }: { d: AgentDecision; user: string }) {
  const [v, setV] = useState<VerifyResponse | "error" | null>(null);
  const ens = `https://sepolia.app.ens.domains/${user}`;
  const moves = [...d.txs, ...(d.outcome?.txs ?? []), ...(d.cooloff?.txs ?? [])].filter((t) => t.kind !== "HCS");
  return (
    <details className="rounded-xl border border-line p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Proof · verify this decision</summary>
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          <TxChip href={v && v !== "error" ? v.hcsUrl : hcsTopicUrl} tone="sky" label={`Hedera HCS commitment${d.hcsSequence ? ` #${d.hcsSequence}` : ""}`} />
          <TxChip href={ens} tone="emerald" label="Rules and agents on ENS" />
          {moves.map((t) => <TxChip key={t.txId} href={t.url} label={`${t.kind} · ${t.chain === "sepolia" ? "Etherscan" : "HashScan"}`} />)}
          <TxChip href={`${API}/verify/${d.requestId}`} label="verify JSON" />
        </div>
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => api.verify(d.requestId).then(setV).catch(() => setV("error"))}>
          Recompute the hash now
        </button>
        {v === "error" && <div className="text-xs text-rose-300">Could not verify right now.</div>}
        {v && v !== "error" && (
          <div className={`text-xs ${v.matches ? "text-emerald-300" : "text-rose-300"}`}>
            {v.matches ? "✓ The hash on Hedera matches this decision." : "✗ The hash does not match."}
          </div>
        )}
        {d.rulesVerified !== undefined && <div className="text-xs text-muted">Rules hash on ENS {d.rulesVerified ? "matches ✓" : "does NOT match ✗"} the rules the agents used.</div>}
      </div>
    </details>
  );
}
