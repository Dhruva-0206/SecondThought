"use client";
import { useEffect, useState } from "react";
import { DEMO_USER, RESOLVER } from "@/lib/config";
import { ProfileCard } from "@/components/ProfileCard";
import { ScoreCard } from "@/components/ScoreCard";
import { TxChip } from "@/components/TxChip";

// Where every "on ENS" link goes: the name's records, read live in the browser. The ENS manager app does not list
// our wildcard subnames (it says they don't exist), although they resolve through ENS.
export default function EnsRecords() {
  const [name, setName] = useState("");
  useEffect(() => setName(new URLSearchParams(window.location.search).get("name") || DEMO_USER), []);
  if (!name) return null;
  return (
    <div className="space-y-4">
      <h1 className="break-all text-xl font-bold">{name} on ENS</h1>
      <p className="text-sm text-muted">Text records read just now from Sepolia ENS in your browser. Subnames are served by our resolver (ENSIP-10 wildcard).</p>
      <ProfileCard name={name} />
      <ScoreCard user={name} />
      <TxChip href={`https://sepolia.etherscan.io/address/${RESOLVER}`} label="Our resolver · Etherscan" />
    </div>
  );
}
