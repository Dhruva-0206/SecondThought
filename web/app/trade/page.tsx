"use client";
import { useState } from "react";
import type { AgentDecision } from "@shared/types";
import { api } from "@/lib/api";
import { rememberPurchase } from "@/lib/format";
import { NeedAccount } from "@/components/NeedAccount";
import { DecisionView } from "@/components/DecisionView";
import { Thinking } from "@/components/Thinking";

const tokens = ["HBAR", "USDC", "ETH", "WBTC", "UNI", "PEPE"];

function Trade({ name }: { name: string }) {
  const [tokenIn, setIn] = useState("USDC");
  const [tokenOut, setOut] = useState("PEPE");
  const [amount, setAmount] = useState("1500");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AgentDecision | null>(null);
  const [error, setError] = useState("");

  const n = Number(amount);
  const valid = n > 0 && tokenIn !== tokenOut;

  async function go() {
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const item = `Trade ${tokenIn} → ${tokenOut}`;
      const d = await api.decide({ kind: "TRADE", userEnsName: name, amount: n, tokenIn, tokenOut, item });
      rememberPurchase(d.requestId, { item, amountInr: n });
      setResult(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const select = "input appearance-none";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Trade</h1>
        <p className="text-sm text-muted">Impulse trading gets the same second thought as impulse shopping.</p>
      </div>
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
        Uniswap swap coming next. For now the agents decide and the decision is recorded; the swap itself is not executed yet.
      </div>
      <div className="card space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-sm text-muted">Sell
            <select className={select} value={tokenIn} onChange={(e) => setIn(e.target.value)}>{tokens.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="space-y-1 text-sm text-muted">Buy
            <select className={select} value={tokenOut} onChange={(e) => setOut(e.target.value)}>{tokens.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
        </div>
        <label className="block space-y-1 text-sm text-muted">Amount (₹)
          <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
        </label>
        {tokenIn === tokenOut && <p className="text-sm text-amber-300">Pick two different tokens.</p>}
        <button className="btn-primary w-full" disabled={!valid || busy} onClick={go}>{busy ? "…" : "Ask my agents"}</button>
      </div>
      {busy && <Thinking />}
      {error && <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
      {result && <DecisionView key={result.requestId} d={result} />}
    </div>
  );
}

export default function Page() {
  return <NeedAccount>{(name) => <Trade name={name} />}</NeedAccount>;
}
