"use client";
import { useEffect, useRef } from "react";

// Brings an element on screen once it mounts (the Buy buttons sit above it, so on a phone it would appear off-screen).
export function useScrollIntoView<T extends HTMLElement>(block: ScrollLogicalPosition = "start") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block });
  }, [block]);
  return ref;
}

export function Thinking() {
  const ref = useScrollIntoView<HTMLDivElement>("center");
  return (
    <div ref={ref} className="card flex items-center gap-3" role="status">
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </span>
      <span className="text-sm text-slate-300">Your agents are discussing…</span>
    </div>
  );
}
