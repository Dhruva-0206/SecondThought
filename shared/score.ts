// Discipline score (0-100) and streak, from the user's own decisions. Written to the user's ENS text records (flag: score).
import type { AgentDecision } from "./types.ts";

export const SCORE_KEYS = { score: "secondthought.score", streak: "secondthought.streak", updated: "secondthought.score.updated" } as const;
const WINDOW = 20;

// Points for one finished decision; undefined = still open, it does not count yet.
export function pointsOf(d: AgentDecision): number | undefined {
  if (d.decision === "ALLOW") return 100; // a purchase within the rules
  if (d.decision === "BLOCK_AND_SAVE") {
    if (d.cooloff?.state === "EXECUTED") return 0; // bought it anyway
    if (d.cooloff?.state === "CANCELLED") return 90; // waited, then changed their mind
    if (d.cooloff?.state === "WAITING") return undefined;
    return 70; // an impulse, but the money stayed saved
  }
  if (d.outcome?.result === "EXECUTED") return 80; // big purchase, asked first
  if (d.outcome?.result === "REFUSED") return 40;
  return undefined;
}

// history: newest first. score = average of the last 20 finished decisions.
// streak = latest finished decisions in a row without buying anyway or being refused.
export function disciplineOf(history: AgentDecision[]): { score: number; streak: number } | undefined {
  const points = history.map(pointsOf).filter((p): p is number => p !== undefined);
  if (!points.length) return undefined;
  const recent = points.slice(0, WINDOW);
  const broke = points.findIndex((p) => p <= 40);
  return { score: Math.round(recent.reduce((a, b) => a + b, 0) / recent.length), streak: broke < 0 ? points.length : broke };
}
