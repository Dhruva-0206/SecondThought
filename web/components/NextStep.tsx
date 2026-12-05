"use client";
import Link from "next/link";
import { useState } from "react";

// Shown while a purchase waits for the friend: tells the user what to do and gives them a link to send.
export function NextStep({ user, friend }: { user: string; friend: string }) {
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
      {copied === "no" && <div className="break-all font-mono text-xs text-muted">{`${window.location.origin}${path}`}</div>}
    </div>
  );
}
