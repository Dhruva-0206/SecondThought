"use client";
import { useEffect, useState } from "react";
import { AGENT_KEYS, USER_KEYS, computeRulesHash, readRecords, type Records } from "@/lib/ens";
import { short } from "@/lib/format";

interface Loaded { user: Records; spend: Records; save: Records }

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-sm">
      <span className="shrink-0 text-muted">{k}</span>
      <span className={`min-w-0 truncate text-right ${mono ? "font-mono text-xs" : ""}`} title={v}>{v || "—"}</span>
    </div>
  );
}

// Reads every record live from ENS (Sepolia). Retries a few times: a name minted seconds ago can take a moment to show up.
export function ProfileCard({ name }: { name: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let stop = false;
    setData(null);
    setError("");
    (async () => {
      for (let attempt = 0; attempt < 20 && !stop; attempt++) {
        setTries(attempt);
        try {
          const [user, spend, save] = await Promise.all([
            readRecords(name, USER_KEYS),
            readRecords(`spend.${name}`, AGENT_KEYS),
            readRecords(`save.${name}`, AGENT_KEYS),
          ]);
          if (user.role === "user") { if (!stop) setData({ user, spend, save }); return; }
          if (attempt === 19 && !stop) setError(`${name} has no SecondThought records on ENS.`);
        } catch {
          if (attempt === 19 && !stop) setError(`Couldn't read ${name} from ENS right now.`);
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
    })();
    return () => { stop = true; };
  }, [name, nonce]);

  if (error)
    return (
      <div className="card flex flex-wrap items-center justify-between gap-3 text-sm text-rose-300">
        <span>{error}</span>
        <button className="btn-ghost" onClick={() => setNonce((n) => n + 1)}>Retry</button>
      </div>
    );
  if (!data) return <div className="card animate-pulse text-sm text-muted">Reading {name} from ENS…{tries > 2 ? ` still waiting for the new records to show up (${tries})` : ""}</div>;

  const { user, spend, save } = data;
  const verified = computeRulesHash(user) === user.rulesHash;
  return (
    <section className="card space-y-4" aria-label="Agent profile">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted">Agent profile · live from ENS</div>
          <h3 className="text-lg font-bold">{name}</h3>
        </div>
        {verified ? (
          <span className="rounded-full border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-300">Rules verified ✓</span>
        ) : (
          <span className="rounded-full border border-rose-500/40 px-3 py-1 text-xs font-semibold text-rose-300">Rules do not match their hash</span>
        )}
      </div>
      <div className="divide-y divide-line">
        <Row k="role" v={user.role} />
        <Row k="goal" v={`${user.goal} · ₹${Number(user.goalAmountInr).toLocaleString("en-IN")}`} />
        <Row k="monthly budget" v={`₹${Number(user.monthlyBudget).toLocaleString("en-IN")}`} />
        <Row k="per-purchase limit" v={`₹${Number(user.perPurchaseLimit).toLocaleString("en-IN")}`} />
        <Row k="friend" v={user.friend} />
        <Row k="rulesHash" v={short(user.rulesHash, 10, 6)} mono />
        <Row k="Hedera account" v={user["hedera.account"]} mono />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[{ label: `spend.${name}`, r: spend }, { label: `save.${name}`, r: save }].map(({ label, r }) => (
          <div key={label} className="rounded-xl border border-line p-3">
            <div className="mb-1 truncate text-sm font-semibold" title={label}>{label}</div>
            <Row k="role" v={r.role} />
            <Row k="model" v={r.model} />
            <Row k="version" v={r.version} />
            <Row k="promptHash" v={short(r.promptHash, 8, 6)} mono />
            <Row k="Hedera account" v={r["hedera.account"]} mono />
          </div>
        ))}
      </div>
    </section>
  );
}
