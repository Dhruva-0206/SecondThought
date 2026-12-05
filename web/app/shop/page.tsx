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
  { name: "Coffee", price: 250, merchant: "Corner Cafe", icon: "☕" },
  { name: "Lunch", price: 400, merchant: "Office canteen", icon: "🍱" },
  { name: "Late-night Zomato order", price: 800, merchant: "Zomato", icon: "🌙" },
  { name: "Sneakers", price: 4500, merchant: "Myntra", icon: "👟" },
  { name: "Concert ticket", price: 2500, merchant: "BookMyShow", icon: "🎟️" },
  { name: "Laptop", price: 20000, merchant: "Croma", icon: "💻" },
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Shop</h1>
        <p className="text-sm text-muted">Pick something. Your agents decide before any money moves.</p>
      </div>
      <RulesBar name={name} refresh={result?.requestId} />
      <AskByVoice busy={busy !== null} onAsk={(item, price) => buy({ name: item, price, merchant: "Asked by voice", icon: "🎤" })} />
      <CartUpload busy={busy !== null} onAsk={(item, price, merchant) => buy({ name: item, price, merchant, icon: "🧾" })} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <div key={it.name} className="card flex flex-col justify-between gap-3">
            <div>
              <div className="text-2xl" aria-hidden>{it.icon}</div>
              <div className="mt-1 text-sm font-semibold leading-snug">{it.name}</div>
              <div className="text-lg font-bold">{inr(it.price)}</div>
            </div>
            <button className="btn-primary w-full" disabled={busy !== null} onClick={() => buy(it)} aria-label={`Buy ${it.name}`}>
              {busy === it.name ? "…" : "Buy"}
            </button>
          </div>
        ))}
      </div>
      {busy && <Thinking />}
      {error && <ErrorCard message={error.msg} onRetry={() => buy(error.it)} />}
      {result && <DecisionView key={result.requestId} d={result} />}
    </div>
  );
}

export default function Page() {
  return <NeedAccount>{(name) => <Shop name={name} />}</NeedAccount>;
}
