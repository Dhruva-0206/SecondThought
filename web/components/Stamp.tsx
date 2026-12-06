"use client";
import { useEffect } from "react";
import type { Decision } from "@shared/types";

const LOOK: Record<Decision, { label: string; cls: string }> = {
  ALLOW: { label: "Allowed", cls: "border-accent text-accent" },
  BLOCK_AND_SAVE: { label: "Blocked", cls: "border-white bg-white text-ink" },
  NEEDS_APPROVAL: { label: "Ask a friend", cls: "border-dashed border-white text-white" },
};

// The verdict lands like a stamp. Blocked also buzzes a phone once.
export function Stamp({ decision, small = false }: { decision: Decision; small?: boolean }) {
  useEffect(() => {
    if (decision === "BLOCK_AND_SAVE" && !small) navigator.vibrate?.([40, 50, 40]);
  }, [decision, small]);
  const l = LOOK[decision];
  return (
    <span className={`stamp inline-block shrink-0 rounded-md border-2 font-extrabold uppercase ${small ? "px-2 py-0.5 text-[11px] tracking-wider" : "px-3 py-1.5 text-lg tracking-[0.14em]"} ${l.cls}`}>
      {l.label}
    </span>
  );
}
