"use client";
import { useQuery } from "@tanstack/react-query";
import { SCORE_KEYS } from "@shared/score";
import { readText } from "@/lib/ens";
import { ensRecordsUrl } from "@/lib/config";
import { useFeatures } from "@/lib/features";

// The friend sees how the person is doing, read live from their ENS text records (the server writes them after decisions).
export function ScoreCard({ user }: { user: string }) {
  const on = useFeatures().score;
  const { data, isError } = useQuery({
    queryKey: ["score", user],
    queryFn: async () => {
      const [score, streak, updated] = await Promise.all([SCORE_KEYS.score, SCORE_KEYS.streak, SCORE_KEYS.updated].map((k) => readText(user, k)));
      return { score, streak, updated };
    },
    enabled: !!on && user.includes("."),
    refetchInterval: 15_000,
    retry: 1,
  });
  if (!on) return null;
  const score = Number(data?.score);
  return (
    <section className="card space-y-2 border-violet-500/30" aria-label="Discipline score">
      <div className="text-xs uppercase tracking-wider text-muted">Discipline score · live from ENS</div>
      {data?.score ? (
        <>
          <div className="flex items-end justify-between gap-3">
            <div><span className={`text-4xl font-extrabold ${score >= 75 ? "text-emerald-300" : score >= 50 ? "text-amber-300" : "text-rose-300"}`}>{score}</span><span className="text-muted"> / 100</span></div>
            <div className="text-right text-sm"><b className="text-lg">🔥 {data.streak}</b><div className="text-xs text-muted">decisions in a row</div></div>
          </div>
          <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-400" style={{ width: `${Math.min(100, Math.max(0, score))}%` }} /></div>
          <p className="text-xs text-muted">
            Average of the last 20 decisions: staying within the rules or keeping a blocked amount saved scores high, buying anyway scores zero.{" "}
            <a className="underline" href={ensRecordsUrl(user)} target="_blank" rel="noreferrer">See the records ↗</a>
            {data.updated && ` Updated ${new Date(data.updated).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.`}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">{isError ? "Could not read ENS right now." : data ? "No score yet. It appears after the next decision." : "Reading ENS…"}</p>
      )}
    </section>
  );
}
