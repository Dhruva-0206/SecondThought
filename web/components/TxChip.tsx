import type { SwapInfo, TxRef } from "@shared/types";
import { short } from "@/lib/format";

// Small marks, drawn here: Hedera (an H with two bars) and Ethereum (a diamond). Anything else gets an arrow.
function Mark({ href }: { href: string }) {
  const p = { viewBox: "0 0 16 16", className: "h-3.5 w-3.5 shrink-0", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, "aria-hidden": true };
  if (href.includes("hashscan")) return <svg {...p}><path d="M4 2v12M12 2v12M4 8h8M4 5.5h8M4 10.5h8" /></svg>;
  if (href.includes("etherscan")) return <svg {...p} strokeLinejoin="round"><path d="M8 1.5l4.5 6.5L8 14.5 3.5 8zM3.5 8L8 10.5 12.5 8" /></svg>;
  return <svg {...p}><path d="M5 11l6-6M6 5h5v5" /></svg>;
}

export function TxChip({ label, href, hash }: { label: string; href: string; hash?: string; tone?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" title={hash} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white">
      <Mark href={href} />
      <span className="truncate">{label}</span>
    </a>
  );
}

export function chipsFor(d: { txs: TxRef[]; usdcOut?: number; amountInr?: number; swap?: SwapInfo }) {
  return d.txs.map((t) => {
    const label: Record<string, string> = { PAYMENT: "Payment", SAVINGS: "Savings transfer", DEFI: "SaucerSwap swap", SWAP: "Uniswap swap", SCHEDULE: "Schedule", HCS: "Proof on Hedera" };
    return <TxChip key={t.txId} href={t.url} hash={short(t.txId, 10, 6)} label={label[t.kind] ?? "ENS record"} />;
  });
}
