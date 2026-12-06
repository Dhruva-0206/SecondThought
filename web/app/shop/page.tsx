"use client";
import { useState } from "react";
import type { AgentDecision } from "@shared/types";
import { api } from "@/lib/api";
import { inr, rememberPurchase } from "@/lib/format";
import { NeedAccount } from "@/components/NeedAccount";
import { DecisionView } from "@/components/DecisionView";
import { Thinking } from "@/components/Thinking";
import { ErrorCard } from "@/components/ErrorCard";
import { RulesBar } from "@/components/RulesBar";
import { AskByVoice } from "@/components/Voice";
import { CartUpload } from "@/components/CartUpload";

const items = [
  { name: "Coffee", price: 250, merchant: "Corner Cafe" },
  { name: "Lunch", price: 400, merchant: "Office canteen" },
  { name: "Late-night Zomato order", price: 800, merchant: "Zomato" },
  { name: "Sneakers", price: 4500, merchant: "Myntra" },
  { name: "Concert ticket", price: 2500, merchant: "BookMyShow" },
  { name: "Laptop", price: 20000, merchant: "Croma" },
];

function Shop({ name }: { name: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<AgentDecision | null>(null);
  const [error, setError] = useState<{ msg: string; it: (typeof items)[number] } | null>(null);

  async function buy(it: (typeof items)[number]) {
    setBusy(it.name);
    setResult(null);
    setError(null);
    try {
      const d = await api.decide({ kind: "PURCHASE", userEnsName: name, amount: it.price, item: it.name, merchant: it.merchant });
      rememberPurchase(d.requestId, { item: it.name, amountInr: it.price });
      setResult(d);
    } catch (e) {
      setError({ msg: (e as Error).message, it });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold">Shop</h1>
        <p className="text-muted">Pick something. Your agents decide before any money moves.</p>
      </div>
      <RulesBar name={name} refresh={result?.requestId} />
      <ul className="divide-y divide-line">
        {items.map((it) => (
          <li key={it.name} className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <div className="truncate font-medium">{it.name}</div>
              <div className="text-xs text-muted">{it.merchant}</div>
            </div>
            <div className="flex shrink-0 items-center gap-4">
              <span className="num text-lg">{inr(it.price)}</span>
              <button className="btn-primary min-h-10 px-5" disabled={busy !== null} onClick={() => buy(it)} aria-label={`Buy ${it.name}`}>
                {busy === it.name ? "…" : "Buy"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <details className="group">
        <summary className="flex cursor-pointer items-center justify-between py-1 text-sm font-medium text-muted">
          Other ways to ask
          <svg viewBox="0 0 24 24" className="chev h-4 w-4 transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
        </summary>
        <div className="space-y-3 pt-4">
          <AskByVoice busy={busy !== null} onAsk={(item, price) => buy({ name: item, price, merchant: "Asked by voice" })} />
          <CartUpload busy={busy !== null} onAsk={(item, price, merchant) => buy({ name: item, price, merchant })} />
        </div>
      </details>
      {busy && <Thinking />}
      {error && <ErrorCard message={error.msg} onRetry={() => buy(error.it)} />}
      {result && <DecisionView key={result.requestId} d={result} />}
    </div>
  );
}

export default function Page() {
  return <NeedAccount>{(name) => <Shop name={name} />}</NeedAccount>;
}
