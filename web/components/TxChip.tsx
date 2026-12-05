import type { SwapInfo, TxRef } from "@shared/types";
import { short } from "@/lib/format";

export function TxChip({ label, href, hash, tone = "slate" }: { label: string; href: string; hash?: string; tone?: "slate" | "amber" | "emerald" | "sky" }) {
  const tones = {
    slate: "border-line text-slate-300",
    amber: "border-amber-500/40 text-amber-300",
    emerald: "border-emerald-500/40 text-emerald-300",
    sky: "border-sky-500/40 text-sky-300",
  };
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border bg-white/[0.03] px-2.5 py-1 text-xs hover:bg-white/10 ${tones[tone]}`}
    >
      <span className="truncate">{label}</span>
      {hash && <span className="text-muted">{short(hash, 8, 4)}</span>}
      <span aria-hidden>↗</span>
    </a>
  );
}

export function chipsFor(d: { txs: TxRef[]; usdcOut?: number; amountInr?: number; swap?: SwapInfo }) {
  return d.txs.map((t) => {
    const where = t.chain === "sepolia" ? "Etherscan" : "HashScan";
    if (t.kind === "SWAP") {
      const s = d.swap;
      const label = s?.actualOut !== undefined ? `${s.amountInEth} ETH → ${s.actualOut} ${s.tokenOut}` : "swap";
      return <TxChip key={t.txId} href={t.url} tone="emerald" label={`Uniswap swap · ${label}`} />;
    }
    if (t.kind === "DEFI") {
      const saved = d.usdcOut !== undefined ? `${d.amountInr !== undefined ? `₹${d.amountInr.toLocaleString("en-IN")} → ` : ""}${d.usdcOut} USDC saved` : "swap";
      return <TxChip key={t.txId} href={t.url} tone="amber" label={`SaucerSwap swap · ${saved}`} />;
    }
    if (t.kind === "PAYMENT") return <TxChip key={t.txId} href={t.url} tone="emerald" label="Payment · HBAR" hash={t.txId} />;
    if (t.kind === "SAVINGS") return <TxChip key={t.txId} href={t.url} tone="amber" label="Saved · HBAR transfer" hash={t.txId} />;
    if (t.kind === "SCHEDULE") return <TxChip key={t.txId} href={t.url} tone="sky" label="Schedule tx · HashScan" hash={t.txId} />;
    if (t.kind === "HCS") return <TxChip key={t.txId} href={t.url} tone="sky" label="HCS commitment" hash={t.txId} />;
    return <TxChip key={t.txId} href={t.url} label={`${t.kind} · ${where}`} hash={t.txId} />;
  });
}
