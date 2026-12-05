"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { DEMO_USER } from "@/lib/config";

// Shown while a purchase waits for the friend: tells the user what to do and gives them a link to send.
export function NextStep({ user, friend, requestId }: { user: string; friend: string; requestId?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const path = `/friend?user=${encodeURIComponent(user)}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied("yes");
    } catch {
      setCopied("no"); // clipboard blocked: show the link so it can be copied by hand
    }
    setTimeout(() => setCopied((c) => (c === "yes" ? "" : c)), 2000);
  }
  return (
    <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
      <div><b>Next step:</b> ask {friend} to open the Friend page and approve or refuse.</div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost px-3 py-1.5 text-xs" onClick={copy}>{copied === "yes" ? "Link copied ✓" : "Copy link for " + friend}</button>
        <Link href={path} className="btn-ghost px-3 py-1.5 text-xs">Open the Friend page →</Link>
      </div>
      {requestId && user === DEMO_USER && (
        <div className="space-y-1">
          <div className="text-xs text-muted">Judge mode, no wallet: answer as the demo friend (a real ENS write signed by the friend key).</div>
          <div className="flex gap-2">
            {(["APPROVED", "REFUSED"] as const).map((v) => (
              <button key={v} className="btn-ghost px-3 py-1.5 text-xs" disabled={busy}
                onClick={() => { setBusy(true); setErr(""); api.demoFriend(requestId, v).catch((e: Error) => setErr(e.message)).finally(() => setBusy(false)); }}>
                {busy ? "Writing to ENS…" : v === "APPROVED" ? "Approve as friend" : "Refuse as friend"}
              </button>
            ))}
          </div>
          {err && <div className="text-xs text-rose-300">{err}</div>}
        </div>
      )}
      {copied === "no" && <div className="break-all font-mono text-xs text-muted">{`${window.location.origin}${path}`}</div>}
    </div>
  );
}
