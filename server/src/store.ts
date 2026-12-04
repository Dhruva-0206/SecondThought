// Local JSON store (server/data/, git-ignored). Good enough for the hackathon.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { AgentDecision } from "../../shared/types.ts";

export interface StoredDecision {
  ensName: string;
  amountInr: number;
  decision: AgentDecision;
}

const dir = new URL("../data/", import.meta.url);
const file = new URL("decisions.json", dir);

function load(): StoredDecision[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as StoredDecision[]) : [];
}

export function addDecision(d: StoredDecision): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify([d, ...load()], null, 2));
}

export const decisionsFor = (ensName: string): StoredDecision[] =>
  load().filter((d) => d.ensName === ensName);
