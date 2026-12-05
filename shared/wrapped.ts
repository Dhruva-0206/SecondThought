// "SecondThought Wrapped": the numbers on the shareable card, from the user's own history.
import type { AgentDecision } from "./types.ts";

export interface Wrapped {
  savedInr: number;
  blocked: number;
  decisions: number;
  at60Inr: number; // sum of the "worth at 60" figures the server put on each blocked purchase
  best?: { item: string; amountInr: number; requestId: string; hcsUrl?: string };
}

export function wrappedOf(history: AgentDecision[]): Wrapped {
  // Trades are not "purchases": the card is about shopping that was stopped.
  // One bought anyway after the cooling-off was spent after all, so it does not count.
  const blocked = history.filter((d) => d.decision === "BLOCK_AND_SAVE" && d.cooloff?.state !== "EXECUTED" && !d.item?.startsWith("Trade "));
  const sum = (f: (d: AgentDecision) => number) => Math.round(blocked.reduce((n, d) => n + f(d), 0));
  const top = blocked.reduce<AgentDecision | undefined>((a, d) => ((d.amountInr ?? 0) > (a?.amountInr ?? 0) ? d : a), undefined);
  return {
    savedInr: sum((d) => d.amountInr ?? 0),
    blocked: blocked.length,
    decisions: history.length,
    at60Inr: sum((d) => d.futureValue ?? 0),
    ...(top ? { best: { item: top.item ?? "A purchase", amountInr: top.amountInr!, requestId: top.requestId, hcsUrl: top.txs.find((t) => t.kind === "HCS")?.url } } : {}),
  };
}
