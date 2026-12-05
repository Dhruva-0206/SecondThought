"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";

// Live totals from the server (counts only, no names or items).
export function StatsStrip() {
  const [s, setS] = useState<Awaited<ReturnType<typeof api.siteStats>> | null>(null);
  useEffect(() => { api.siteStats().then(setS).catch(() => undefined); }, []);
  if (!s) return null;
  const cells: [string, string][] = [
    [inr(s.savedInr), "saved from impulse buys"],
    [String(s.purchasesBlocked), "purchases blocked"],
    [String(s.onChainProofs), "proofs on Hedera HCS"],
  ];
  return (
    <section className="grid grid-cols-3 gap-2 text-center">
      {cells.map(([v, l]) => (
        <div key={l} className="card px-2 py-3">
          <div className="text-xl font-extrabold text-emerald-300">{v}</div>
          <div className="text-[11px] text-muted">{l}</div>
        </div>
      ))}
    </section>
  );
}
