"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";

// Live totals from the server (counts only, no names or items). The row keeps its height while loading.
export function StatsStrip() {
  const [s, setS] = useState<Awaited<ReturnType<typeof api.siteStats>> | null>(null);
  useEffect(() => { api.siteStats().then(setS).catch(() => undefined); }, []);
  const cells: [string, string][] = [
    [s ? inr(s.savedInr) : "", "saved"],
    [s ? String(s.purchasesBlocked) : "", "blocked"],
    [s ? String(s.onChainProofs) : "", "proofs on Hedera"],
  ];
  return (
    <section className="rule grid grid-cols-3 gap-4 pt-6" aria-label="Live totals">
      {cells.map(([v, l]) => (
        <div key={l}>
          <div className="num h-8 text-2xl font-semibold">{v || <span className="block h-6 w-16 animate-pulse rounded bg-white/5" />}</div>
          <div className="mt-1 text-xs text-muted">{l}</div>
        </div>
      ))}
    </section>
  );
}
