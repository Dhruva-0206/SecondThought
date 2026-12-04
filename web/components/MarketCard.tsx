import type { MarketSnapshot } from "@shared/types";

// Real market data from a Uniswap v3 pool on Ethereum mainnet. Demo mode is labelled loudly.
export function MarketCard({ m, title = "Market · live from Uniswap v3" }: { m: MarketSnapshot; title?: string }) {
  const up = m.priceChangePct2h >= 0;
  return (
    <section className="card space-y-3" aria-label="Market data">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs uppercase tracking-wider text-muted">{title}</div>
        {m.demo && <span className="rounded-full border border-amber-500/60 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-300">Demo mode · +25% forced</span>}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs text-muted">{m.token} price</div>
          <div className="text-lg font-bold">{m.priceNow.toLocaleString("en-US", { maximumFractionDigits: m.priceNow < 1 ? 6 : 2 })}</div>
          <div className="text-xs text-muted">{m.quote}</div>
        </div>
        <div>
          <div className="text-xs text-muted">2h change</div>
          <div className={`text-lg font-bold ${up ? "text-emerald-300" : "text-rose-300"}`}>{up ? "+" : ""}{m.priceChangePct2h}%</div>
        </div>
        <div>
          <div className="text-xs text-muted">Volatility</div>
          <div className="text-lg font-bold">{Math.round(m.volatility * 100)}%</div>
          <div className="text-xs text-muted">annualised</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <a className="underline hover:text-white" href={m.poolUrl} target="_blank" rel="noreferrer">from Uniswap v3 pool {m.poolAddress.slice(0, 8)}…{m.poolAddress.slice(-4)} ↗</a>
        {m.source === "cache" && <span className="text-amber-300">(last cached value, live read failed)</span>}
      </div>
    </section>
  );
}
