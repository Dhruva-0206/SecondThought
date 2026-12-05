// Local JSON store in DATA_DIR (default server/data/, git-ignored). Good enough for the hackathon.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentDecision } from "../../shared/types.ts";

export interface StoredDecision {
  ensName: string;
  amountInr: number;
  kind: "PURCHASE" | "TRADE";
  category?: string; // PURCHASE: from the rule layer, used for the weekly category count
  tokenIn?: string; // TRADE, kept so an approved trade can be swapped later
  tokenOut?: string;
  telegram?: { chatId: string; messageId: number }; // the friend's approval message, edited once the result is final
  askedBy?: string; // Telegram chat that asked about this purchase, told when the friend answers
  executing?: boolean; // set before the server pays/swaps after an approval, so a crash can never pay twice
  decision: AgentDecision;
}

// DATA_DIR lets a host put the store on a persistent disk. Read on each call: .env is loaded after the imports.
export const dataDir = (): string => resolve(process.env.DATA_DIR || fileURLToPath(new URL("../data/", import.meta.url)));
export function dataFile(name: string): string {
  mkdirSync(dataDir(), { recursive: true });
  return join(dataDir(), name);
}
const file = () => dataFile("decisions.json");

function load(): StoredDecision[] {
  return existsSync(file()) ? (JSON.parse(readFileSync(file(), "utf8")) as StoredDecision[]) : [];
}

export function addDecision(d: StoredDecision): void {
  writeFileSync(file(), JSON.stringify([d, ...load()], null, 2));
}

export const allDecisions = (): StoredDecision[] => load();

export const decisionsFor = (ensName: string): StoredDecision[] =>
  load().filter((d) => d.ensName === ensName);

// Openings: the private inputs of each HCS commitment (never contains the salt, item or merchant).
// The salt lives only in .env (HEDERA_COMMIT_SALT).
export interface StoredOpening {
  requestId: string;
  decision: string;
  amountInr: number;
  rulesHash: string;
  promptHash: string;
  timestamp: string;
  topicId: string;
  hcsSequence: number;
  hcsUrl: string;
}

const openingsFile = () => dataFile("openings.json");

function loadOpenings(): Record<string, StoredOpening> {
  return existsSync(openingsFile()) ? (JSON.parse(readFileSync(openingsFile(), "utf8")) as Record<string, StoredOpening>) : {};
}

export function addOpening(o: StoredOpening): void {
  writeFileSync(openingsFile(), JSON.stringify({ ...loadOpenings(), [o.requestId]: o }, null, 2));
}

export const getOpening = (requestId: string): StoredOpening | undefined => loadOpenings()[requestId];

export const decisionById = (requestId: string): StoredDecision | undefined =>
  load().find((d) => d.decision.requestId === requestId);

// Merge a change into one stored decision (used when the friend answers).
export function patchDecision(requestId: string, patch: (d: StoredDecision) => void): void {
  const all = load();
  const hit = all.find((d) => d.decision.requestId === requestId);
  if (!hit) return;
  patch(hit);
  writeFileSync(file(), JSON.stringify(all, null, 2));
}
