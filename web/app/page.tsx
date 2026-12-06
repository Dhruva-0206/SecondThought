"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateUserResponse } from "@shared/types";
import { api } from "@/lib/api";
import { DEMO_USER, PARENT_NAME, TAGLINE } from "@/lib/config";
import { Story } from "@/components/Story";
import { useUser } from "@/components/Providers";
import { ProfileCard } from "@/components/ProfileCard";
import { TxChip } from "@/components/TxChip";
import { ErrorCard } from "@/components/ErrorCard";
import { StatsStrip } from "@/components/StatsStrip";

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
    <div className="space-y-10">
      <Story />

      <div className="seq space-y-6" style={{ animationDelay: "2.2s" }}>
        <p className="text-lg leading-snug text-muted">
          {TAGLINE.split(". ")[0]}. <span className="text-white">{TAGLINE.split(". ")[1]}</span>
        </p>
        <Link href="/judge" className="btn-primary w-full min-h-14 text-lg">Try it in 60 seconds</Link>
      </div>

      <StatsStrip />

      <section className="rule space-y-4 pt-6">
        <h2 className="label">Your account</h2>
        {name ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">You are</div>
              <div className="mono truncate">{name}</div>
            </div>
            <Link href="/shop" className="btn-primary">Go to the shop</Link>
          </div>
        ) : (
          <div className="space-y-2">
            <button className="btn-ghost w-full" onClick={useDemo}>Explore the shop with the demo account</button>
            <p className="text-center text-xs text-muted">{DEMO_USER}, no sign-up, no wallet</p>
          </div>
        )}

        <details className="rule group">
          <summary className="flex cursor-pointer items-center justify-between py-4 text-sm font-medium">
            {name ? "Switch account" : "Or create your own"}
            <svg viewBox="0 0 24 24" className="chev h-4 w-4 text-muted transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
          </summary>
          <div className="space-y-3 pb-2">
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
                {busy ? "Minting your agents on Sepolia" : "Create my agents"}
              </button>
              {name && name !== DEMO_USER && <button className="btn-ghost" onClick={useDemo}>Use demo account</button>}
            </div>
            {busy && <p className="text-xs text-muted">This writes your ENS records on-chain and takes about 15 seconds.</p>}
            {error && <ErrorCard message={error} onRetry={create} />}
          </div>
        </details>
      </section>

      {created && (
        <section className="rule space-y-3 pt-6">
          <h2 className="text-lg font-semibold">Your agents are live</h2>
          <ul className="mono space-y-1 text-sm">
            <li>{created.ensName} <span className="text-muted">you</span></li>
            <li>{created.spendEnsName} <span className="text-muted">Spend agent</span></li>
            <li>{created.saveEnsName} <span className="text-muted">Save agent</span></li>
          </ul>
          <div className="flex flex-wrap gap-2">
            {created.txs.map((t) => <TxChip key={t.txId} href={t.url} label="ENS records" hash={t.txId} />)}
          </div>
        </section>
      )}

      {name && (
        <details className="rule group">
          <summary className="flex cursor-pointer items-center justify-between py-4 text-sm font-medium">Your agents on ENS<svg viewBox="0 0 24 24" className="chev h-4 w-4 text-muted transition-transform duration-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg></summary>
          <ProfileCard name={name} />
        </details>
      )}
    </div>
  );
}
