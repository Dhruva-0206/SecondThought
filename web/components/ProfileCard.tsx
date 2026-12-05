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
        <Row k="Saving for" v={`${user.goal} · ₹${Number(user.goalAmountInr).toLocaleString("en-IN")}`} />
        <Row k="Monthly budget" v={`₹${Number(user.monthlyBudget).toLocaleString("en-IN")}`} />
        <Row k="Limit per purchase" v={`₹${Number(user.perPurchaseLimit).toLocaleString("en-IN")}`} />
        <Row k="Friend who approves" v={user.friend} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { label: `spend.${name}`, title: "Spend agent", job: "Argues for the purchase", r: spend },
          { label: `save.${name}`, title: "Save agent", job: "Argues against waste", r: save },
        ].map(({ label, title, job, r }) => (
          <div key={label} className="rounded-xl border border-line p-3">
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-xs text-muted">{job} · {r.model}</div>
            <div className="mt-1 truncate font-mono text-xs text-muted" title={label}>{label}</div>
          </div>
        ))}
      </div>
      <details className="rounded-xl border border-line p-3 text-sm">
        <summary className="cursor-pointer text-muted">Details</summary>
        <p className="mt-2 text-xs text-muted">Anyone can recompute the rules hash from the rules above, so the rules can't be changed in secret.</p>
        <div className="mt-2 divide-y divide-line">
          <Row k="Rules hash" v={short(user.rulesHash, 10, 6)} mono />
          <Row k="Prompt hash (both agents)" v={short(spend.promptHash, 8, 6)} mono />
          <Row k="Agent version" v={spend.version} />
          <Row k="Your Hedera account" v={user["hedera.account"]} mono />
          <Row k="Spend agent Hedera account" v={spend["hedera.account"]} mono />
          <Row k="Save agent Hedera account" v={save["hedera.account"]} mono />
        </div>
      </details>
    </section>
  );
}
