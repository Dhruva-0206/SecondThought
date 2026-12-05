// pnpm demo -> one command: topup if USER < 50 HBAR, clear server/data/, start the real server,
// send the 3 demo requests (rules read from ENS), verify each commitment, the friend refuses on ENS, print a summary table, stop the server.
// Works in PowerShell: no shell commands, children are started with node directly.
import { spawn, type ChildProcess } from "node:child_process";
import { rmSync } from "node:fs";
import type { AgentDecision, VerifyResponse } from "../shared/types.ts";
import { balanceHbar, requireEnv } from "../server/hedera/client.ts";
import { requests, userEnsName } from "./demo-requests.ts";
import { friendAnswer } from "../server/ens/friend.ts";

const PORT = 8798;
const base = `http://localhost:${PORT}`;
const children: ChildProcess[] = [];
const node = (script: string, env: Record<string, string> = {}, wait = false) =>
  new Promise<void>((resolve, reject) => {
    const p = spawn(process.execPath, ["--import", "tsx", script], { env: { ...process.env, ...env }, stdio: wait ? "inherit" : "ignore" });
    children.push(p);
    if (!wait) return resolve();
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${script} exited with ${code}`))));
  });
const stopAll = () => children.forEach((c) => c.kill());

try {
  const user = requireEnv("HEDERA_USER_ID");
  const balance = await balanceHbar(user);
  console.log(`USER balance: ${balance} HBAR`);
  if (balance < 50) {
    console.log("USER below 50 HBAR: topping up...");
    await node("server/hedera/topup.ts", {}, true);
  }

  rmSync(new URL("../server/data/", import.meta.url), { recursive: true, force: true });
  await node("server/src/index.ts", { SERVER_PORT: String(PORT), TELEGRAM_BOT_TOKEN: "" }); // keep the dev server the only bot poller
  for (let i = 0; ; i++) {
    try { await fetch(`${base}/stats/x`); break; } catch { if (i > 40) throw new Error("server did not start"); await new Promise((r) => setTimeout(r, 500)); }
  }

  const rows: string[][] = [];
  let approvalId: string | undefined;
  for (const [, body] of requests) {
    const res = await fetch(`${base}/decide`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = (await res.json()) as AgentDecision & { error?: string };
    if (!res.ok) throw new Error(`/decide failed: ${d.error ?? res.status}`);
    const v = (await (await fetch(`${base}/verify/${d.requestId}`)).json()) as VerifyResponse;
    if (d.decision === "NEEDS_APPROVAL") approvalId = d.requestId;
    console.log(`rules read from ENS (${body.userEnsName}), verified against its rulesHash record: ${d.rulesVerified ? "yes" : "NO"}`);
    const main = d.txs.find((t) => t.kind !== "HCS") ?? d.txs[0];
    rows.push([
      d.decision, body.item ?? "", String(body.amount), d.decision === "NEEDS_APPROVAL" ? "-" : String(d.amountHbar),
      d.usdcOut !== undefined ? String(d.usdcOut) : "-", main?.url ?? "", v.matches ? "yes" : "NO",
    ]);
    console.log(`
${d.decision}: ${body.item} (₹${body.amount})`);
    console.log(`  Spend agent: ${d.spendAgentSays}`);
    console.log(`  Save agent:  ${d.saveAgentSays}`);
    console.log(`  Reason:      ${d.finalReason}`);
    console.log(`  Txs:         ${d.txs.map((t) => `${t.kind} ${t.url}`).join(" | ")}`);
  }

  if (approvalId) {
    const state = async () => ((await (await fetch(`${base}/approval/${approvalId}`)).json()) as { state: string }).state;
    console.log(`
Friend moment: /approval before the friend answers: ${await state()}`);
    const t = await friendAnswer(userEnsName, approvalId, "REFUSED");
    console.log(`  Shan refuses on ENS (signed by the friend key): ${t.url}`);
    let now = await state();
    for (let i = 0; i < 15 && now === "PENDING"; i++) { await new Promise((r) => setTimeout(r, 2000)); now = await state(); }
    console.log(`  /approval now (read live from ENS): ${now}`);
  }

  const head = ["decision", "item", "₹", "HBAR", "USDC saved", "HashScan link", "verified"];
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]) => r.map((c, i) => c.padEnd(w[i])).join(" | ");
  console.log("\n" + line(head) + "\n" + w.map((n) => "-".repeat(n)).join("-+-"));
  rows.forEach((r) => console.log(line(r)));
  console.log(`\nStats: ${JSON.stringify(await (await fetch(`${base}/stats/dhruva.secondthought.eth`)).json())}`);
  console.log(`HCS topic: https://hashscan.io/testnet/topic/${requireEnv("HEDERA_TOPIC_ID")}`);
} finally {
  stopAll();
}
