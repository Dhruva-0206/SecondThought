// pnpm demo:decide  -> sends 3 requests to the real server and prints decisions + HashScan links.
import type { AgentDecision } from "../shared/types.ts";
import { requests, userEnsName } from "./demo-requests.ts";

const base = process.env.DEMO_API_URL ?? "http://localhost:8788";

for (const [label, body] of requests) {
  const res = await fetch(`${base}/decide`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = (await res.json()) as AgentDecision & { error?: string };
  if (!res.ok) { console.error(`${label}: HTTP ${res.status} ${d.error ?? ""}`); process.exit(1); }
  console.log(`\n== ${label}`);
  console.log(`  decision: ${d.decision}  (₹${body.amount} = ${d.amountHbar} HBAR)${d.approval ? `  approval: ${d.approval}` : ""}`);
  console.log(`  spend agent: ${d.spendAgentSays}`);
  console.log(`  save agent:  ${d.saveAgentSays}`);
  console.log(`  reason:      ${d.finalReason}`);
  for (const t of d.txs) console.log(`  ${t.kind.padEnd(8)} ${t.url}`);
  console.log(`  HCS sequence: ${d.hcsSequence}`);
}
const stats = await (await fetch(`${base}/stats/${userEnsName}`)).json();
console.log("\nstats:", JSON.stringify(stats));
