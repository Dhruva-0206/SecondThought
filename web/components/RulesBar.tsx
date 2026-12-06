"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { readRecords } from "@/lib/ens";
import { inr } from "@/lib/format";
import { DEMO_USER } from "@/lib/config";

interface Bar { limit: number; budget: number; left: number; goal: string; goalAmount: number; saved: number }

// Limits come from the user's ENS records. "Left this month" is counted like the server does
// (server/src/decide.ts buildContext): monthly budget minus ALLOWED decisions in this UTC month; the demo account starts clean.
export function RulesBar({ name, refresh }: { name: string; refresh?: string }) {
  const [bar, setBar] = useState<Bar | null>(null);
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const [r, history, stats] = await Promise.all([
          readRecords(name, ["perPurchaseLimit", "monthlyBudget", "goal", "goalAmountInr"]),
          api.history(name),
          api.stats(name),
        ]);
        const now = new Date();
        const spent = history
          .filter((d) => {
            const t = new Date(d.createdAt);
            return d.decision === "ALLOW" && t.getUTCFullYear() === now.getUTCFullYear() && t.getUTCMonth() === now.getUTCMonth();
          })
          .reduce((s, d) => s + (d.amountInr ?? 0), 0);
        const budget = Number(r.monthlyBudget);
        if (!stop) setBar({ limit: Number(r.perPurchaseLimit), budget, left: name === DEMO_USER ? budget : Math.max(0, budget - spent), goal: r.goal, goalAmount: Number(r.goalAmountInr), saved: stats.savedTotalInr });
      } catch {
        if (!stop) setBar(null); // extra info only: hide it rather than show an error
      }
    })();
    return () => { stop = true; };
  }, [name, refresh]);

  if (!bar) return <div className="h-[84px] animate-pulse rounded-2xl bg-card" aria-hidden />;
  const pct = bar.goalAmount > 0 ? Math.min(100, Math.round((bar.saved / bar.goalAmount) * 100)) : 0;
  return (
    <div className="space-y-3" aria-label="Your rules">
      <div className="grid grid-cols-3 gap-4">
        <div><div className="label">Per buy</div><div className="num mt-1 text-lg">{inr(bar.limit)}</div></div>
        <div><div className="label">Left</div><div className="num mt-1 text-lg">{inr(bar.left)}</div></div>
        <div><div className="label truncate">{bar.goal || "Goal"}</div><div className="num mt-1 text-lg">{inr(bar.saved)}</div></div>
      </div>
      <div className="h-1 rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Goal progress">
        <div className="h-1 rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
