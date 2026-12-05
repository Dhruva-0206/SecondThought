"use client";
import { useCallback, useEffect, useState } from "react";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain, useWalletClient } from "wagmi";
import { parseAbi, toFunctionSelector } from "viem";
import { sepolia } from "viem/chains";
import { approvalRecordKey, type AgentDecision, type ApprovalRecordValue, type ApprovalState } from "@shared/types";
import { api } from "@/lib/api";
import { DEMO_USER, RESOLVER } from "@/lib/config";
import { nodeOf, publicClient, readText } from "@/lib/ens";
import { inr, recallPurchase } from "@/lib/format";
import { useUser } from "@/components/Providers";
import { TxChip } from "@/components/TxChip";
import { ErrorCard } from "@/components/ErrorCard";
import { ScoreCard } from "@/components/ScoreCard";
import { etherscanTx } from "@/lib/ens";

const abi = parseAbi(["function setText(bytes32 node, string key, string value)"]);
const NEW_LIMIT = "999999";
const NOT_AUTHORISED = toFunctionSelector("NotAuthorised()");

// Short, readable reason for a failed call. The resolver's own error is NotAuthorised().
function explain(e: unknown): string {
  const msg = (e as Error).message ?? "";
  if (msg.includes(NOT_AUTHORISED)) return "reverted: NotAuthorised() (the ENS resolver refused this wallet)";
  if (/reverted|execution/i.test(msg)) return "reverted by the ENS resolver";
  return ((e as { shortMessage?: string }).shortMessage ?? msg).split(/\r?\n/)[0];
}

interface Row { d: AgentDecision; state: ApprovalState }

export default function FriendPage() {
  const { name: saved } = useUser();
  const [user, setUser] = useState(DEMO_USER);
  const [friendName, setFriendName] = useState("");
  const [friendAddr, setFriendAddr] = useState<string>("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [lastTx, setLastTx] = useState<{ hash: string; text: string } | null>(null);
  const [blocked, setBlocked] = useState<{ reason: string } | { unexpected: true } | null>(null);
  const [trying, setTrying] = useState(false);

  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connectors, connect, isPending: connecting, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: switching } = useSwitchChain();
  const { data: wallet } = useWalletClient();

  // A link from the shop (?user=alice.secondthought.eth) wins over this browser's own account.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("user")?.trim().toLowerCase();
    if (q || saved) setUser(q || saved!);
  }, [saved]);

  const load = useCallback(async (u: string) => {
    setLoading(true);
    setLoadError("");
    try {
      const list = (await api.history(u)).filter((d) => d.decision === "NEEDS_APPROVAL");
      const states = await Promise.all(list.map((d) => api.approval(d.requestId).then((r) => r.state).catch(() => "PENDING" as ApprovalState)));
      setRows(list.map((d, i) => ({ d, state: states[i] })));
      const f = await readText(u, "friend").catch(() => "");
      setFriendName(f);
      const a = f ? await publicClient.getEnsAddress({ name: f }).catch(() => null) : null;
      setFriendAddr(a ?? "");
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(user); }, [user, load]);

  const wrongChain = isConnected && chainId !== sepolia.id;
  const notFriend = isConnected && friendAddr && address && address.toLowerCase() !== friendAddr.toLowerCase();

  async function answer(d: AgentDecision, value: ApprovalRecordValue) {
    if (!wallet || !address) return;
    setBusyId(d.requestId);
    setActionError("");
    try {
      const args = [nodeOf(user), approvalRecordKey(d.requestId), value] as const;
      await publicClient.simulateContract({ account: address, address: RESOLVER, abi, functionName: "setText", args });
      const hash = await wallet.writeContract({ address: RESOLVER, abi, functionName: "setText", args, chain: sepolia });
      await publicClient.waitForTransactionReceipt({ hash });
      setLastTx({ hash, text: `${value === "APPROVED" ? "Approved" : "Refused"} on ENS` });
      void api.approval(d.requestId).catch(() => undefined); // nudges the server to act on the answer right away
      setRows((rs) => rs.map((r) => (r.d.requestId === d.requestId ? { ...r, state: value } : r)));
    } catch (e) {
      setActionError(explain(e));
    } finally {
      setBusyId(null);
    }
  }

  // The key demo moment: the friend tries to change the spending limit. The resolver must refuse.
  // A read-only simulation (eth_call) from the friend's address, so it works without a wallet and sends nothing.
  const asWho = (friendAddr || address) as `0x${string}` | undefined;
  async function tryChangeLimit() {
    if (!asWho) return;
    setTrying(true);
    setBlocked(null);
    try {
      await publicClient.simulateContract({
        account: asWho, address: RESOLVER, abi, functionName: "setText", args: [nodeOf(user), "perPurchaseLimit", NEW_LIMIT],
      });
      setBlocked({ unexpected: true }); // nothing is sent; this must not happen
    } catch (e) {
      setBlocked({ reason: explain(e) });
    } finally {
      setTrying(false);
    }
  }

  const friendLabel = friendName || "the friend";
  // Why Approve/Refuse can't be pressed yet, in plain words. Empty = they can.
  const whyDisabled = !isConnected
    ? `Connect ${friendLabel}'s wallet (step 1) to answer.`
    : wrongChain
      ? "Switch your wallet to Sepolia to answer."
      : notFriend
        ? `Only ${friendLabel}'s wallet can answer. Switch accounts in MetaMask.`
        : "";
  const pending = rows.filter((r) => r.state === "PENDING");
  const done = rows.filter((r) => r.state !== "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Friend</h1>
        <p className="text-sm text-muted">Approve or refuse a friend's big purchase. Your answer is one text record on ENS, signed with your wallet.</p>
      </div>

      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">1. Connect your wallet</h2>
          {isConnected && <button className="text-xs text-muted underline" onClick={() => disconnect()}>disconnect</button>}
        </div>
        {!isConnected ? (
          <>
            <button className="btn-primary w-full sm:w-auto" disabled={connecting || connectors.length === 0} onClick={() => connect({ connector: connectors[0], chainId: sepolia.id })}>
              {connecting ? "Check MetaMask…" : "Connect MetaMask"}
            </button>
            {connectError && <p className="text-sm text-rose-300">{connectError.message.split("\n")[0]}</p>}
            <p className="text-xs text-muted">Sepolia only. The web app never sees a key.</p>
          </>
        ) : (
          <div className="space-y-2 text-sm">
            <div className="font-mono text-xs">{address}</div>
            {wrongChain ? (
              <button className="btn-primary" disabled={switching} onClick={() => switchChain({ chainId: sepolia.id })}>Switch to Sepolia</button>
            ) : (
              <div className="text-emerald-300">Connected on Sepolia ✓</div>
            )}
            {notFriend && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-200">
                This wallet is not {friendName}. ENS will only accept answers from the friend's wallet ({friendAddr.slice(0, 8)}…).
              </div>
            )}
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">2. Whose purchases?</h2>
        <div className="flex gap-2">
          <input className="input" value={user} onChange={(e) => setUser(e.target.value.trim().toLowerCase())} aria-label="User ENS name" />
          <button className="btn-ghost" onClick={() => load(user)} disabled={loading}>{loading ? "…" : "Reload"}</button>
        </div>
        {friendName && <p className="text-xs text-muted">Their friend on ENS: {friendName}</p>}
        {loadError && <ErrorCard message={loadError} onRetry={() => load(user)} />}
      </section>

      <ScoreCard user={user} />

      <section className="space-y-3">
        <h2 className="font-semibold">3. Waiting for you ({pending.length})</h2>
        {pending.length === 0 && !loading && !loadError && <div className="card text-sm text-muted">Nothing is waiting. Ask {user} to try buying the laptop in the shop.</div>}
        {pending.map(({ d }) => {
          const meta = recallPurchase(d.requestId);
          const item = d.item ?? meta?.item ?? "a purchase";
          const amt = d.amountInr ?? meta?.amountInr;
          return (
            <div key={d.requestId} className="card space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm text-muted">{item}</div>
                  <div className="text-2xl font-bold">{amt !== undefined ? inr(amt) : `${d.amountHbar} HBAR`}</div>
                </div>
                <span className="rounded-full border border-sky-500/50 bg-sky-500/10 px-3 py-1 text-xs font-bold uppercase text-sky-300">Needs approval</span>
              </div>
              <p className="text-sm text-slate-300">{d.saveAgentSays}</p>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-primary" disabled={!!whyDisabled || busyId !== null} onClick={() => answer(d, "APPROVED")}>
                  {busyId === d.requestId ? "Signing…" : "Approve"}
                </button>
                <button className="btn border border-rose-500/50 text-rose-200 hover:bg-rose-500/10" disabled={!!whyDisabled || busyId !== null} onClick={() => answer(d, "REFUSED")}>
                  Refuse
                </button>
              </div>
              {whyDisabled && <p className="text-xs text-muted">{whyDisabled}</p>}
            </div>
          );
        })}
        {actionError && <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{actionError}</div>}
        {lastTx && (
          <div className="card flex flex-wrap items-center gap-2 text-sm">
            <span>{lastTx.text}.</span>
            <TxChip href={etherscanTx(lastTx.hash)} label="ENS record · Etherscan" hash={lastTx.hash} tone="sky" />
          </div>
        )}
        {done.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted">Already answered</div>
            {done.map(({ d, state }) => (
              <div key={d.requestId} className="card flex items-center justify-between gap-3 py-3 text-sm">
                <span className="truncate">{d.item ?? recallPurchase(d.requestId)?.item ?? "purchase"} · {d.amountInr !== undefined ? inr(d.amountInr) : `${d.amountHbar} HBAR`}</span>
                <span className={state === "APPROVED" ? "text-emerald-300" : "text-rose-300"}>{state === "APPROVED" ? "Approved ✓" : "Refused ✗"}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card space-y-3 border-amber-500/30">
          <h2 className="font-semibold">4. What a friend can NOT do</h2>
          <p className="text-sm text-muted">A friend can answer approvals. Can they also loosen the rules, like raising the spending limit? Try it. This is a safe simulation as {friendLabel}: nothing is signed or sent.</p>
          <button className="btn border border-amber-500/60 text-amber-200 hover:bg-amber-500/10" disabled={!asWho || trying} onClick={tryChangeLimit}>
            {trying ? "Trying…" : "Try to change their spending limit"}
          </button>
          {blocked && "reason" in blocked && (
            <div role="alert" data-testid="blocked-card" className="rounded-2xl border-2 border-rose-500 bg-rose-500/15 p-4">
              <div className="text-lg font-extrabold text-rose-200">⛔ Blocked</div>
              <p className="mt-1 text-sm text-rose-100">As a friend you can only approve or refuse. You cannot change their rules.</p>
              <p className="mt-3 break-words font-mono text-xs text-rose-200/80">
                setText({user}, "perPurchaseLimit", "{NEW_LIMIT}") → {blocked.reason}
              </p>
              <p className="mt-2 text-xs text-rose-200/70">Rejected by the ENS resolver on Sepolia before anything was sent.</p>
            </div>
          )}
          {blocked && "unexpected" in blocked && (
            <div className="rounded-xl border border-amber-500 bg-amber-500/10 p-3 text-sm text-amber-200">Unexpected: the resolver would accept this. Nothing was sent. Check the resolver permissions.</div>
          )}
        </section>
    </div>
  );
}
