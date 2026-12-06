"use client";
import { useState, type ReactNode } from "react";
import type { AgentDecision, ApprovalOutcome, TxRef } from "@shared/types";
import { api } from "@/lib/api";
import { DEMO_USER, TAGLINE, ensRecordsUrl } from "@/lib/config";
import { rememberPurchase } from "@/lib/format";
import { chipsFor, TxChip } from "@/components/TxChip";
import { ApprovalLine } from "@/components/DecisionView";
import { Stamp } from "@/components/Stamp";
import { FutureYou } from "@/components/Motion";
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
    <section className="rule space-y-4 py-8" aria-label={`Step ${n}: ${title}`}>
      <div className="flex items-baseline gap-4">
        <span className="num text-4xl font-semibold text-muted">{n}</span>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold leading-snug">{title}</h2>
          <div className="label mt-1.5">Prize: {prize}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function Tap({ label, busyLabel, busy, error, onClick }: { label: string; busyLabel: string; busy: boolean; error: string; onClick: () => void }) {
  return (
    <>
      <button className="btn-primary w-full min-h-12" disabled={busy} onClick={onClick}>{busy ? busyLabel : label}</button>
      {error && <ErrorCard message={error} onRetry={onClick} />}
    </>
  );
}

function Result({ d, note, future = false }: { d: AgentDecision; note?: ReactNode; future?: boolean }) {
  return (
    <div className="space-y-4" role="status">
      <Stamp decision={d.decision} />
      <p className="leading-snug text-slate-200">{d.finalReason}</p>
      {note}
      {future && d.futureValue !== undefined && d.amountInr !== undefined && <FutureYou amount={d.amountInr} value={d.futureValue} delay={300} />}
      <div className="flex flex-wrap gap-2">{chipsFor(d)}</div>
    </div>
  );
}

function Coffee() {
  const [d, setD] = useState<AgentDecision>();
  const r = useRun();
  return (
    <Step n={1} title="A ₹250 coffee goes through" prize="Hedera">
      {d ? <Result d={d} /> : <Tap label="Buy the coffee" busyLabel="Agents are discussing" {...r} onClick={() => r.run(async () => setD(await buy(250, "Coffee", "Corner Cafe")))} />}
    </Step>
  );
}

function Food({ d, set }: { d?: AgentDecision; set: (d: AgentDecision) => void }) {
  const r = useRun();
  return (
    <Step n={2} title="A ₹800 late-night order is stopped and saved" prize="Hedera">
      {d ? <Result d={d} future /> : <Tap label="Order at 1 AM" busyLabel="Blocking and swapping into savings" {...r} onClick={() => r.run(async () => set(await buy(800, "Late-night Zomato order", "Zomato")))} />}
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
      {d && !answer && r.busy && <ApprovalLine state="PENDING" friend="the demo friend" />}
      {answer && (
        <>
          <ApprovalLine state="APPROVED" outcome={answer.outcome} friend="the demo friend" />
          <div className="flex flex-wrap gap-2">
            {answer.tx && <TxChip href={answer.tx.url} label="Friend's ENS record" />}
            <TxChip href={ensRecordsUrl(DEMO_USER)} label="Live ENS records" />
          </div>
        </>
      )}
      {!answer && <Tap label={d ? "Check the friend's answer" : "Buy the laptop, then let the friend answer"} busyLabel="Asking the friend (15 to 40 s)" {...r} onClick={go} />}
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
      <p className="num text-xs text-muted">
        {d.market.token} {d.market.priceChangePct2h}% in 2 h, volatility {Math.round(d.market.volatility * 100)}%{" "}
        <a className="underline" href={d.market.poolUrl} target="_blank" rel="noreferrer">Uniswap v3 pool</a>
      </p>
    );
  return (
    <Step n={5} title="A ₹600 trade: first the real market, then a calm one" prize="Uniswap">
      {real && <div className="space-y-3"><h3 className="label">Real mainnet market, right now</h3><Result d={real} note={seen(real)} /></div>}
      {calm && <div className="space-y-3 pt-4"><h3 className="label">Calm market (demo setting, forced numbers)</h3><Result d={calm} note={seen(calm)} /></div>}
      {!calm && <Tap label={real ? "Now the calm market" : "Try the trade"} busyLabel={real ? "Swapping on Sepolia" : "Reading Uniswap"} {...r} onClick={go} />}
    </Step>
  );
}

export default function Judge() {
  const [food, setFood] = useState<AgentDecision>();
  return (
    <div>
      <div className="space-y-2 pb-6">
        <h1 className="text-3xl font-semibold">The 60-second tour</h1>
        <p className="font-medium text-accent">{TAGLINE}</p>
        <p className="text-muted">Five taps, real testnet transactions, no sign-up, no wallet.</p>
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
