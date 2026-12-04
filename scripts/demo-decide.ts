// pnpm demo:decide  -> sends 3 requests to the real server and prints decisions + HashScan links.
// Demo rate is HBAR_INR_RATE=100 (testnet demo rate): 250 INR = 2.5 HBAR, 800 INR = 8 HBAR. A single transfer is capped at 20 HBAR.
import type { AgentDecision, DecisionRequest } from "../shared/types.ts";

const base = process.env.DEMO_API_URL ?? "http://localhost:8788";
const userEnsName = "demo.secondthought.eth";
const requests: [string, DecisionRequest][] = [
  ["Coffee (expect ALLOW)", { kind: "PURCHASE", userEnsName, amount: 250, item: "Coffee", merchant: "Corner Cafe" }],
  ["Late-night Zomato order (expect BLOCK_AND_SAVE)", { kind: "PURCHASE", userEnsName, amount: 800, item: "Late-night Zomato order", merchant: "Zomato" }],
  ["Big purchase (expect NEEDS_APPROVAL)", { kind: "PURCHASE", userEnsName, amount: 20000, item: "Laptop", merchant: "Croma" }],
];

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
