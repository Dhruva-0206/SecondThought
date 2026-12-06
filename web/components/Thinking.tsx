"use client";
import { useEffect, useRef, useState } from "react";
import { Check } from "./Motion";

// Brings an element on screen once it mounts (the Buy buttons sit above it, so on a phone it would appear off-screen).
export function useScrollIntoView<T extends HTMLElement>(block: ScrollLogicalPosition = "start") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block });
  }, [block]);
  return ref;
}

// The order the server really works in. The ticks are timed, not reported: the last step stays open until the answer arrives.
const STEPS = ["Rules checked", "Agents debated", "Money moved", "Proof written to Hedera"];
const TICK_MS = [900, 2400, 4200];

export function Thinking() {
  const ref = useScrollIntoView<HTMLDivElement>("center");
  const [done, setDone] = useState(0);
  useEffect(() => {
    const timers = TICK_MS.map((ms, i) => setTimeout(() => setDone(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div ref={ref} className="rise space-y-3 py-2" role="status" aria-label="Your agents are working">
      {STEPS.map((s, i) => (
        <div key={s} className={`flex items-center gap-3 text-sm transition-colors duration-300 ${i < done ? "text-white" : i === done ? "text-slate-300" : "text-muted/60"}`}>
          <span className="flex h-5 w-5 items-center justify-center">
            {i < done ? <Check className="h-4 w-4 text-accent" /> : i === done ? <span className="pulse-soft h-2 w-2 rounded-full bg-accent" /> : <span className="h-1.5 w-1.5 rounded-full bg-line" />}
          </span>
          {s}
        </div>
      ))}
    </div>
  );
}
