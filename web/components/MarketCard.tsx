import type { MarketSnapshot } from "@shared/types";

// Real market data from a Uniswap v3 pool on Ethereum mainnet. Demo mode is labelled loudly.
export function MarketCard({ m, title = "Market, live from Uniswap v3" }: { m: MarketSnapshot; title?: string }) {
  const up = m.priceChangePct2h >= 0;
  return (
    <section className="space-y-4" aria-label="Market data">
      <div className="flex items-center justify-between gap-2">
        <div className="label">{title}</div>
        {m.demo && <span className="rounded-md border border-white px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">Demo mode +25% forced</span>}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <div className="text-xs text-muted">{m.token} price</div>
          <div className="num mt-1 text-xl">{m.priceNow.toLocaleString("en-US", { maximumFractionDigits: m.priceNow < 1 ? 6 : 2 })}</div>
          <div className="text-xs text-muted">{m.quote}</div>
        </div>
        <div>
          <div className="text-xs text-muted">2h change</div>
          <div className={`num mt-1 text-xl ${up ? "text-accent" : "text-white"}`}>{up ? "+" : ""}{m.priceChangePct2h}%</div>
        </div>
        <div>
          <div className="text-xs text-muted">Volatility</div>
          <div className="num mt-1 text-xl">{Math.round(m.volatility * 100)}%</div>
          <div className="text-xs text-muted">annualised</div>
        </div>
      </div>
      <div className="text-xs text-muted">
        <a className="underline hover:text-white" href={m.poolUrl} target="_blank" rel="noreferrer">Uniswap v3 pool {m.poolAddress.slice(0, 8)}…{m.poolAddress.slice(-4)}</a>
        {m.source === "cache" && <span> (last cached value, live read failed)</span>}
      </div>
    </section>
  );
}
