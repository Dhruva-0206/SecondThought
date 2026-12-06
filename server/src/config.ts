// Demo config loader. UserRules are read from ENS (PR #39); this file is the demo default.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { UserRules } from "../../shared/types.ts";

export interface AgentConfig {
  persona: { name: string; salaryInr: number; age: number };
  rules: UserRules;
  thresholds: {
    lowBudgetLeftPct: number;
    lateNight: { fromHourIst: number; toHourIst: number; minAmountInr: number };
    repeatCategoryPerWeek: number;
    priceSpikePct: number;
    volatilityLimit: number;
    maxTradesPerWeek: number;
  };
  impulseKeywords: string[];
  impulseCategories: string[];
  categories: Record<string, string[]>;
}

const file = new URL("../config/demo-rules.json", import.meta.url);
const raw = JSON.parse(readFileSync(file, "utf8")) as AgentConfig & { _note?: string };
const { _note, ...config } = raw;
void _note;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// JSON with object keys sorted at every level, so the hash does not depend on key order.
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

// rulesHash = sha256(canonical JSON of the rules config). ensName and rulesHash are left out,
// so every user of the same config gets the same hash (this is what the ENS record holds).
export function configRulesHash(c: AgentConfig = config): string {
  const { ensName: _e, rulesHash: _h, ...rules } = c.rules;
  void _e; void _h;
  return sha256(canonicalJson({ ...c, rules }));
}

export const agentConfig: AgentConfig = config;
export const impulseKeywords = config.impulseKeywords.map((k) => k.toLowerCase());

export function loadRules(ensName: string): UserRules {
  // Demo: every ENS name gets the same rules, with its own name.
  return { ...config.rules, ensName, rulesHash: configRulesHash() };
}

// Hash of the rules actually in use (e.g. read from ENS). Same config + same user values = same hash.
export const rulesHash = (r?: UserRules) => (r ? configRulesHash({ ...config, rules: r }) : configRulesHash());

export function hbarInrRate(): number {
  const rate = Number(process.env.HBAR_INR_RATE);
  if (!rate || rate <= 0) throw new Error("Missing or invalid HBAR_INR_RATE in .env (INR per 1 HBAR).");
  return rate;
}
export const inrToHbar = (inr: number) => Math.round((inr / hbarInrRate()) * 1e4) / 1e4;
