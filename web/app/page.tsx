"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateUserResponse } from "@shared/types";
import { api } from "@/lib/api";
import { DEMO_USER, PARENT_NAME } from "@/lib/config";
import { useUser } from "@/components/Providers";
import { ProfileCard } from "@/components/ProfileCard";
import { TxChip } from "@/components/TxChip";
import { ErrorCard } from "@/components/ErrorCard";
import { StatsStrip } from "@/components/StatsStrip";

const steps = [
  ["1", "Create your agents", "A Spend agent and a Save agent get their own ENS names and public rules."],
  ["2", "Try to buy something", "The agents debate. A rule layer decides, an LLM argues, and every decision is hashed on Hedera."],
  ["3", "Your friend has the last word", "Big purchases wait for a friend's ENS approval. The friend can approve or refuse, and nothing else."],
];

export default function Setup() {
  const { name, setName } = useUser();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreateUserResponse | null>(null);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const r = await api.createUser(input.trim().toLowerCase());
      setCreated(r);
      setName(r.ensName);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function useDemo() {
    setCreated(null);
    setName(DEMO_USER);
    router.push("/shop");
  }

  return (
    <div className="space-y-8">
      <section className="pt-2">
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          Every agent project protects you from your agent. <span className="text-emerald-400">We protect you from yourself.</span>
        </h1>
        <p className="mt-3 text-muted">Two AI agents argue before you spend. What you don't waste moves into savings, on-chain.</p>
      </section>

      <StatsStrip />

      <section className="card space-y-4">
        {name ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">You are</div>
              <div className="truncate font-semibold">{name}</div>
            </div>
            <Link href="/shop" className="btn-primary">Go to the shop →</Link>
          </div>
        ) : (
          <div className="space-y-2">
            <button className="btn-primary w-full py-3 text-base" onClick={useDemo}>Try it now with the demo account</button>
            <p className="text-center text-xs text-muted">{DEMO_USER} · no sign-up, no wallet</p>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />{name ? "switch account" : "or create your own"}<span className="h-px flex-1 bg-line" /></div>

        <div className="space-y-2">
          <label htmlFor="name" className="text-sm text-muted">Pick a name. No wallet needed.</label>
          <div className="flex items-center gap-2">
            <input
              id="name"
              className="input"
              placeholder="alice"
              value={input}
              maxLength={20}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && input && !busy && create()}
            />
            <span className="shrink-0 text-sm text-muted">.{PARENT_NAME}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" disabled={busy || input.trim().length < 3} onClick={create}>
              {busy ? "Minting your agents on Sepolia…" : "Create my agents"}
            </button>
            {name && name !== DEMO_USER && <button className="btn-ghost" onClick={useDemo}>Use demo account</button>}
          </div>
          {busy && <p className="text-xs text-muted">This writes your ENS records on-chain and takes about 15 seconds.</p>}
          {error && <ErrorCard message={error} onRetry={create} />}
        </div>
      </section>

      {created && (
        <section className="card space-y-3">
          <h2 className="text-lg font-bold">Your agents are live ✓</h2>
          <ul className="space-y-1 font-mono text-sm">
            <li>{created.ensName} <span className="text-muted">(you)</span></li>
            <li>{created.spendEnsName} <span className="text-muted">(Spend agent)</span></li>
            <li>{created.saveEnsName} <span className="text-muted">(Save agent)</span></li>
          </ul>
          <div className="flex flex-wrap gap-2">
            {created.txs.map((t) => <TxChip key={t.txId} href={t.url} label="ENS records · Etherscan" hash={t.txId} />)}
          </div>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        {steps.map(([n, t, d]) => (
          <div key={n} className="card">
            <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-bold text-emerald-300">{n}</div>
            <div className="font-semibold">{t}</div>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>

      {name && <ProfileCard name={name} />}
    </div>
  );
}
