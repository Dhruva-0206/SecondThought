"use client";
import { useState, type ReactNode } from "react";
import type { AgentDecision, ApprovalOutcome, TxRef } from "@shared/types";
import { api } from "@/lib/api";
import { DEMO_USER, TAGLINE, ensRecordsUrl } from "@/lib/config";
import { inr, rememberPurchase } from "@/lib/format";
import { chipsFor, TxChip } from "@/components/TxChip";
import { ApprovalLine, VerdictBadge } from "@/components/DecisionView";
import { CoolOffPanel } from "@/components/CoolOff";
import { ErrorCard } from "@/components/ErrorCard";
import { PrizeCards } from "@/components/PrizeCards";

// The guided 60-second tour. Always the demo account, so a judge needs no sign-up and no wallet.
function buy(amount: number, item: string, merchant: string) {
  return api.decide({ kind: "PURCHASE", userEnsName: DEMO_USER, amount, item, merchant }).then((d) => {
    rememberPurchase(d.requestId, { item, amountInr: amount });
    return d;
  });
}
const trade = (demoCalm?: boolean) =>
  api.decide({ kind: "TRADE", userEnsName: DEMO_USER, amount: 600, tokenIn: "ETH", tokenOut: "USDC", item: "Trade ETH → USDC", demoCalm });

function useRun() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return { busy, error, run };
}

function Step({ n, title, prize, children }: { n: number; title: string; prize: string; children: ReactNode }) {
  return (
    <section className="card space-y-3" aria-label={`Step ${n}: ${title}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-bold text-emerald-300">{n}</span>
        <div>
          <h2 className="font-bold leading-snug">{title}</h2>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">Prize: {prize}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function Tap({ label, busyLabel, busy, error, onClick }: { label: string; busyLabel: string; busy: boolean; error: string; onClick: () => void }) {
  return (
    <>
      <button className="btn-primary w-full py-3" disabled={busy} onClick={onClick}>{busy ? busyLabel : label}</button>
      {error && <ErrorCard message={error} onRetry={onClick} />}
    </>
  );
}

function Result({ d, note }: { d: AgentDecision; note?: ReactNode }) {
  return (
    <div className="space-y-2 text-sm" role="status">
      <VerdictBadge decision={d.decision} />
      <p>{d.finalReason}</p>
      {note}
      <div className="flex flex-wrap gap-2">{chipsFor(d)}</div>
    </div>
  );
}

function Coffee() {
  const [d, setD] = useState<AgentDecision>();
  const r = useRun();
  return (
    <Step n={1} title="A ₹250 coffee goes through" prize="Hedera">
      {d ? <Result d={d} /> : <Tap label="Buy the coffee" busyLabel="Agents are discussing…" {...r} onClick={() => r.run(async () => setD(await buy(250, "Coffee", "Corner Cafe")))} />}
    </Step>
  );
}

function Food({ d, set }: { d?: AgentDecision; set: (d: AgentDecision) => void }) {
  const r = useRun();
  return (
    <Step n={2} title="A ₹800 late-night order is stopped and saved" prize="Hedera">
      {d ? (
        <Result d={d} note={d.futureYouSays && <p className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2"><b className="text-violet-300">Future you, at 60:</b> {d.futureYouSays}</p>} />
      ) : (
        <Tap label="Order at 1 AM" busyLabel="Blocking and swapping into savings…" {...r} onClick={() => r.run(async () => set(await buy(800, "Late-night Zomato order", "Zomato")))} />
      )}
    </Step>
  );
}

function Friend() {
  const [d, setD] = useState<AgentDecision>();
  const [answer, setAnswer] = useState<{ tx?: TxRef; outcome?: ApprovalOutcome }>();
  const r = useRun();
  const go = () =>
    r.run(async () => {
      const asked = d ?? (await buy(20000, "Laptop", "Croma"));
      setD(asked);
      // On a retry the first answer may already have gone through: read it before writing again.
      const seen = d ? await api.approval(d.requestId) : undefined;
      setAnswer(seen?.outcome ? seen : await api.demoFriend(asked.requestId, "APPROVED"));
    });
  return (
    <Step n={3} title="A ₹20,000 laptop has to ask a friend" prize="ENS">
      {d && <Result d={d} />}
      {d && !answer && r.busy && <p className="text-sm text-sky-200">Nothing moves yet. The demo friend is writing &quot;approved&quot; to ENS on Sepolia (15 to 40 seconds)…</p>}
      {answer && (
        <>
          <ApprovalLine state="APPROVED" outcome={answer.outcome} friend="the demo friend" />
          <div className="flex flex-wrap gap-2">
            {answer.tx && <TxChip href={answer.tx.url} tone="emerald" label="Friend's ENS record · Etherscan" />}
            <TxChip href={ensRecordsUrl(DEMO_USER)} label={`${DEMO_USER} · live ENS records`} />
          </div>
        </>
      )}
      {!answer && <Tap label={d ? "Check the friend's answer" : "Buy the laptop, then let the friend answer"} busyLabel="Asking the friend…" {...r} onClick={go} />}
    </Step>
  );
}

function CoolOffStep({ food }: { food?: AgentDecision }) {
  return (
    <Step n={4} title="Still want the food? Cool off first" prize="Hedera">
      {food?.decision === "BLOCK_AND_SAVE" ? (
        <CoolOffPanel key={food.requestId} d={food} />
      ) : (
        <p className="text-sm text-muted">Do step 2 first. Then schedule the same order as a Hedera payment you can cancel.</p>
      )}
    </Step>
  );
}

function Trades() {
  const [real, setReal] = useState<AgentDecision>();
  const [calm, setCalm] = useState<AgentDecision>();
  const r = useRun();
  const go = () =>
    r.run(async () => {
      if (!real) setReal(await trade());
      setCalm(await trade(true));
    });
  const seen = (d: AgentDecision) =>
    d.market && (
      <p className="text-xs text-muted">
        {d.market.token}: {d.market.priceChangePct2h}% in 2 h, volatility {Math.round(d.market.volatility * 100)}% ·{" "}
        <a className="underline" href={d.market.poolUrl} target="_blank" rel="noreferrer">Uniswap v3 pool ↗</a>
      </p>
    );
  return (
    <Step n={5} title="A ₹600 trade: first the real market, then a calm one" prize="Uniswap">
      {real && <><h3 className="text-xs font-bold uppercase text-muted">Real mainnet market, right now</h3><Result d={real} note={seen(real)} /></>}
      {calm && <><h3 className="text-xs font-bold uppercase text-amber-300">Calm market (demo setting, forced numbers)</h3><Result d={calm} note={seen(calm)} /></>}
      {!calm && <Tap label={real ? "Now the calm market" : "Try the trade"} busyLabel={real ? "Swapping on Sepolia…" : "Reading Uniswap…"} {...r} onClick={go} />}
    </Step>
  );
}

export default function Judge() {
  const [food, setFood] = useState<AgentDecision>();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">The 60-second tour</h1>
        <p className="mt-1 text-sm font-semibold text-emerald-300">{TAGLINE}</p>
        <p className="mt-1 text-sm text-muted">Five taps. Real testnet transactions on a demo account with {inr(1000)} per-buy limit. No sign-up, no wallet.</p>
      </div>
      <Coffee />
      <Food d={food} set={setFood} />
      <Friend />
      <CoolOffStep food={food} />
      <Trades />
      <PrizeCards />
    </div>
  );
}
