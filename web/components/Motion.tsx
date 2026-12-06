"use client";
import { useEffect, useState } from "react";
import { spoken } from "../../server/agents/future";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A number that counts up (rAF, ease-out). Reduced motion shows the final value at once.
export function CountUp({ from, to, ms = 1600, delay = 0, format }: { from: number; to: number; ms?: number; delay?: number; format: (n: number) => string }) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (reduced()) return setV(to);
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / ms));
      setV(from + (to - from) * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, ms, delay]);
  return <span className="num">{format(Math.round(v))}</span>;
}

// Money now, money at 60: the number counts up while a line grows from "now" to "60".
export function FutureYou({ amount, value: exact, delay = 0, big = false }: { amount: number; value: number; delay?: number; big?: boolean }) {
  const value = spoken(exact); // the same rounding the agents say aloud
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  return (
    <div className="space-y-2" aria-label={`${inr(amount)} now is ${inr(value)} at 60`}>
      <div className="label">Future you, at 60</div>
      <div className={`${big ? "text-5xl" : "text-3xl"} font-semibold`}>
        <CountUp from={amount} to={value} delay={delay} format={inr} />
      </div>
      <svg viewBox="0 0 300 44" className="h-11 w-full" preserveAspectRatio="none" aria-hidden>
        <path d="M2 40 C 120 40, 200 36, 298 4" pathLength={1} fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="draw" style={{ animationDelay: `${delay + 200}ms` }} />
      </svg>
      <div className="flex justify-between text-[11px] text-muted"><span>now</span><span>age 60</span></div>
    </div>
  );
}

export function Check({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="draw-fast" />
    </svg>
  );
}
