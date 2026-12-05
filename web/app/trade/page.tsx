"use client";
import { useEffect, useState } from "react";
import type { AgentDecision, MarketSnapshot } from "@shared/types";
import { DEMO_USER } from "@/lib/config";
import { api } from "@/lib/api";
import { rememberPurchase } from "@/lib/format";
import { NeedAccount } from "@/components/NeedAccount";
import { DecisionView } from "@/components/DecisionView";
import { MarketCard } from "@/components/MarketCard";
import { Thinking } from "@/components/Thinking";
import { ErrorCard } from "@/components/ErrorCard";
import { RulesBar } from "@/components/RulesBar";

// Swaps run on Sepolia (Uniswap v3): the server wallet sells ETH. These are the tokens with a liquid pool.
const buyTokens = ["LINK", "UNI", "USDC", "DAI"];
// Which token's mainnet pool is the "chasing the price" signal: the one bought, else ETH.
const signalOf = (buy: string) => (buy === "LINK" || buy === "UNI" ? buy : "ETH");

function Trade({ name }: { name: string }) {
  const [tokenOut, setOut] = useState("LINK");
  const [amount, setAmount] = useState("600");
  const [mode, setMode] = useState<"real" | "fomo" | "calm">("real");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AgentDecision | null>(null);
  const [error, setError] = useState("");
  const [market, setMarket] = useState<MarketSnapshot | null>(null);
  const [marketError, setMarketError] = useState("");

  const signal = signalOf(tokenOut);
  useEffect(() => {
    let stop = false;
    setMarket(null);
    setMarketError("");
    api.market(signal, mode).then((m) => !stop && setMarket(m)).catch((e) => !stop && setMarketError((e as Error).message));
    return () => { stop = true; };
  }, [signal, mode]);

  const n = Number(amount);
  const valid = n > 0;

  async function go() {
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const item = `Trade ETH → ${tokenOut}`;
      const d = await api.decide({ kind: "TRADE", userEnsName: name, amount: n, tokenIn: "ETH", tokenOut, item, demoFomo: mode === "fomo" || undefined, demoCalm: mode === "calm" || undefined });
      rememberPurchase(d.requestId, { item, amountInr: n });
      setResult(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Trade</h1>
        <p className="text-sm text-muted">Impulse trading gets the same second thought as impulse shopping. Allowed trades are real Uniswap v3 swaps on Sepolia.</p>
      </div>

      <RulesBar name={name} refresh={result?.requestId} />

      {market ? <MarketCard m={market} /> : marketError ? <div className="card text-sm text-muted">No live market signal right now. Your agents will decide without it.</div> : <div className="card animate-pulse text-sm text-muted">Reading the Uniswap v3 pool on Ethereum mainnet…</div>}

      <div className="card space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-sm text-muted">Sell
            <select className="input appearance-none" value="ETH" disabled aria-label="Sell"><option>ETH</option></select>
          </label>
          <label className="space-y-1 text-sm text-muted">Buy
            <select className="input appearance-none" value={tokenOut} onChange={(e) => setOut(e.target.value)} aria-label="Buy">{buyTokens.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
        </div>
        <label className="block space-y-1 text-sm text-muted">Amount (₹)
          <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
        </label>
        <label className="block space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
          <b className="text-amber-300">Demo mode</b>
          <select className="input" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Demo mode">
            <option value="real">Off: real market data</option>
            <option value="fomo">Chasing the price: force +25% in 2 hours (blocked)</option>
            {name === DEMO_USER && <option value="calm">Calm market: an allowed trade, real Uniswap swap</option>}
          </select>
        </label>
        <button className="btn-primary w-full" disabled={!valid || busy} onClick={go}>{busy ? "…" : "Ask my agents"}</button>
      </div>

      {busy && <Thinking />}
      {error && <ErrorCard message={error} onRetry={go} />}
      {result && (
        <>
          {result.market && <MarketCard m={result.market} title="What the agents saw" />}
          <DecisionView key={result.requestId} d={result} />
        </>
      )}
    </div>
  );
}

export default function Page() {
  return <NeedAccount>{(name) => <Trade name={name} />}</NeedAccount>;
}
