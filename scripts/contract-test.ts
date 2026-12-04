// pnpm test:contract -> checks the response shapes of the mock and the real server against the contract.
// The real-server half needs Hedera keys in .env, and sends one NEEDS_APPROVAL request (no HBAR moves, one HCS message).
// Without keys (CI) it is skipped.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import type { DecisionRequest } from "../shared/types.ts";

const MOCK = 8797, REAL = 8798;
const hasKeys = existsSync(".env") && /^HEDERA_USER_KEY=.+/m.test(await import("node:fs").then((f) => f.readFileSync(".env", "utf8")));

const is = {
  str: (v: unknown) => typeof v === "string",
  num: (v: unknown) => typeof v === "number",
};
const DECISIONS = ["ALLOW", "BLOCK_AND_SAVE", "NEEDS_APPROVAL"];
const APPROVALS = ["PENDING", "APPROVED", "REFUSED"];

function checkTx(t: any, p: string, errs: string[]) {
  if (!["hedera-testnet", "sepolia"].includes(t?.chain)) errs.push(`${p}.chain`);
  if (!["PAYMENT", "SAVINGS", "DEFI", "SWAP", "HCS"].includes(t?.kind)) errs.push(`${p}.kind`);
  if (!is.str(t?.txId)) errs.push(`${p}.txId`);
  if (!is.str(t?.url)) errs.push(`${p}.url`);
}
function checkDecision(d: any, p: string, errs: string[]) {
  if (!is.str(d?.requestId)) errs.push(`${p}.requestId`);
  if (!DECISIONS.includes(d?.decision)) errs.push(`${p}.decision`);
  for (const k of ["spendAgentSays", "saveAgentSays", "finalReason", "createdAt"]) if (!is.str(d?.[k])) errs.push(`${p}.${k}`);
  if (d?.amountHbar !== undefined && !is.num(d.amountHbar)) errs.push(`${p}.amountHbar`);
  if (d?.usdcOut !== undefined && !is.num(d.usdcOut)) errs.push(`${p}.usdcOut`);
  if (!Array.isArray(d?.txs)) errs.push(`${p}.txs`); else d.txs.forEach((t: any, i: number) => checkTx(t, `${p}.txs[${i}]`, errs));
  if (d?.hcsSequence !== undefined && !is.num(d.hcsSequence)) errs.push(`${p}.hcsSequence`);
  if (d?.approval !== undefined && !APPROVALS.includes(d.approval)) errs.push(`${p}.approval`);
  if ("txLinks" in (d ?? {})) errs.push(`${p}.txLinks (removed in v2)`);
}
function checkStats(s: any, errs: string[]) {
  if (!is.str(s?.ensName)) errs.push("stats.ensName");
  if (!is.num(s?.savedTotalInr)) errs.push("stats.savedTotalInr");
  if (!is.num(s?.savedTotalHbar)) errs.push("stats.savedTotalHbar");
  if (!is.num(s?.savedTotalUsdc)) errs.push("stats.savedTotalUsdc");
  for (const k of DECISIONS) if (!is.num(s?.decisions?.[k])) errs.push(`stats.decisions.${k}`);
}

async function waitUp(base: string) {
  for (let i = 0; i < 40; i++) {
    try { await fetch(`${base}/stats/x`); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error(`${base} did not start`);
}

async function run(name: string, base: string): Promise<string[]> {
  const errs: string[] = [];
  const body: DecisionRequest = { kind: "PURCHASE", userEnsName: "contract-test.secondthought.eth", amount: 50000, item: "Contract test item" };
  const d = await (await fetch(`${base}/decide`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
  checkDecision(d, "decide", errs);
  const a: any = await (await fetch(`${base}/approval/${d.requestId}`)).json();
  if (!APPROVALS.includes(a?.state) || Object.keys(a).length !== 1) errs.push("approval { state } only");
  const h: any = await (await fetch(`${base}/history/${body.userEnsName}`)).json();
  if (!Array.isArray(h)) errs.push("history array"); else h.forEach((x, i) => checkDecision(x, `history[${i}]`, errs));
  checkStats(await (await fetch(`${base}/stats/${body.userEnsName}`)).json(), errs);
  const v: any = await (await fetch(`${base}/verify/${d.requestId}`)).json();
  if (v?.requestId !== d.requestId) errs.push("verify.requestId");
  if (typeof v?.matches !== "boolean") errs.push("verify.matches");
  if (!is.str(v?.hcsUrl)) errs.push("verify.hcsUrl");
  const lg: any = await (await fetch(`${base}/log`)).json();
  if (!Array.isArray(lg)) errs.push("log array");
  else lg.forEach((e: any, i: number) => {
    if (!is.num(e?.sequence)) errs.push(`log[${i}].sequence`);
    if (!is.str(e?.consensusTimestamp)) errs.push(`log[${i}].consensusTimestamp`);
    if (e?.commitment?.v !== 1 || !is.str(e?.commitment?.requestId) || !is.str(e?.commitment?.commitment) || !is.str(e?.commitment?.timestamp)) errs.push(`log[${i}].commitment`);
    if ("item" in (e?.commitment ?? {}) || "merchant" in (e?.commitment ?? {})) errs.push(`log[${i}] leaks item or merchant`);
  });
  console.log(`${errs.length ? "FAIL" : "PASS"} ${name}${errs.length ? ": " + errs.join(", ") : ""}`);
  return errs;
}

const procs: ChildProcess[] = [];
const start = (script: string, env: Record<string, string>) =>
  procs.push(spawn(process.execPath, ["--import", "tsx", script], { env: { ...process.env, ...env }, stdio: "ignore" }));

let failed = false;
try {
  start("server/mock/index.ts", { MOCK_PORT: String(MOCK) });
  await waitUp(`http://localhost:${MOCK}`);
  failed ||= (await run("mock", `http://localhost:${MOCK}`)).length > 0;
  if (hasKeys) {
    start("server/src/index.ts", { SERVER_PORT: String(REAL) });
    await waitUp(`http://localhost:${REAL}`);
    failed ||= (await run("real server", `http://localhost:${REAL}`)).length > 0;
  } else console.log("SKIP real server (no Hedera keys in .env)");
} finally {
  procs.forEach((p) => p.kill());
}
process.exit(failed ? 1 : 0);
