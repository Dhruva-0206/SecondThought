// Writes the discipline score and streak to the user's ENS text records after a decision. Never blocks or fails a request.
import { SCORE_KEYS, disciplineOf } from "../../shared/score.ts";
import { writeRecords } from "../ens/names.ts";
import { isDemoUser } from "./demo.ts";
import { featureOn } from "./features.ts";
import { decisionsFor } from "./store.ts";

// Waits a moment so quick changes become one transaction.
const DELAY_MS = 8_000;
// The score write shares a Sepolia queue with swaps: on the demo account it waits for a quiet minute, so a tour's trade is not held up.
const DEMO_DELAY_MS = 60_000;
// shortcut: in memory and per instance; a restart allows a new day's budget and may rewrite one unchanged score.
const PER_DAY = 100;
let day: number[] = [];
const timers = new Map<string, NodeJS.Timeout>();
const written = new Map<string, string>();

async function write(ensName: string): Promise<void> {
  const d = disciplineOf(decisionsFor(ensName).map((s) => s.decision));
  if (!d) return;
  const value = `${d.score}/${d.streak}`;
  if (written.get(ensName) === value) return; // nothing new: spend no gas
  day = day.filter((t) => Date.now() - t < 86_400_000);
  if (day.length >= PER_DAY) return console.error("score: today's ENS write budget is used up");
  day.push(Date.now());
  written.set(ensName, value);
  try {
    const tx = await writeRecords([{ name: ensName, texts: { [SCORE_KEYS.score]: String(d.score), [SCORE_KEYS.streak]: String(d.streak), [SCORE_KEYS.updated]: new Date().toISOString() } }]);
    console.log(`score ${value} written for ${ensName}: ${tx.url}`);
  } catch (e) {
    written.delete(ensName);
    console.error(`score write failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
  }
}

export function scheduleScore(ensName: string): void {
  if (!featureOn("score")) return;
  clearTimeout(timers.get(ensName));
  timers.set(ensName, setTimeout(() => { timers.delete(ensName); void write(ensName); }, isDemoUser(ensName) ? DEMO_DELAY_MS : DELAY_MS));
}
