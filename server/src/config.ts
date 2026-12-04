// Demo config loader. TODO: UserRules come from ENS later (issue #12).
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { UserRules } from "../../shared/types.ts";

const file = new URL("../config/demo-rules.json", import.meta.url);
const raw = JSON.parse(readFileSync(file, "utf8")) as { rules: UserRules; impulseKeywords: string[] };

export const impulseKeywords = raw.impulseKeywords.map((k) => k.toLowerCase());

export function loadRules(ensName: string): UserRules {
  // Demo: every ENS name gets the same rules, with its own name.
  return { ...raw.rules, ensName };
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const rulesHash = (r: UserRules) => sha256(JSON.stringify(r));

export function hbarInrRate(): number {
  const rate = Number(process.env.HBAR_INR_RATE);
  if (!rate || rate <= 0) throw new Error("Missing or invalid HBAR_INR_RATE in .env (INR per 1 HBAR).");
  return rate;
}
export const inrToHbar = (inr: number) => Math.round((inr / hbarInrRate()) * 1e4) / 1e4;
