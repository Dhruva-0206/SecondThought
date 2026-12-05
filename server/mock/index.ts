// Mock server: returns contract-shaped data so web/ can be built before the real server.
// Run: pnpm mock  (port 8787)
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { futureTemplate, futureValue } from "../agents/future.ts";
import { features } from "../src/features.ts";
import type {
  AgentDecision,
  ApprovalState,
  Decision,
  DecisionRequest,
  ApprovalResponse,
  CreateUserResponse,
  LogEntry,
  MarketSnapshot,
  UserStats,
  VerifyResponse,
} from "../../shared/types.ts";

const HBAR_INR_RATE = Number(process.env.HBAR_INR_RATE ?? 10); // mock rate
const history: AgentDecision[] = [];
const approvals = new Map<string, ApprovalState>();

function decide(req: DecisionRequest): AgentDecision {
  let decision: Decision = "ALLOW";
  if (req.amount > 2000) decision = "NEEDS_APPROVAL";
  else if (req.amount > 500) decision = "BLOCK_AND_SAVE";

  const id = randomUUID();
  if (decision === "NEEDS_APPROVAL") approvals.set(id, "PENDING");

  const what = req.kind === "TRADE" ? `swap ${req.tokenIn} -> ${req.tokenOut}` : req.item ?? "this";
  return {
    requestId: id,
    decision,
    spendAgentSays: `You worked hard this week. ${what} for ₹${req.amount} is fine.`,
    saveAgentSays: `₹${req.amount} is ${Math.round((req.amount / 5000) * 100)}% of what is left for your goal.`,
    finalReason:
      decision === "ALLOW"
        ? "Within budget. Allowed."
        : decision === "BLOCK_AND_SAVE"
          ? "Looks impulsive. Blocked, and the amount moved to your goal."
          : "Above your limit. Sent to your friend for approval.",
    futureValue: futureValue(req.amount, 21),
    futureYouSays: futureTemplate(req.amount, futureValue(req.amount, 21)),
    amountInr: req.amount,
    item: req.item,
    amountHbar: Math.round((req.amount / HBAR_INR_RATE) * 100) / 100,
    usdcOut: decision === "BLOCK_AND_SAVE" ? Math.round((req.amount / HBAR_INR_RATE) * 2.12 * 100) / 100 : undefined,
    txs: [
      {
        chain: "hedera-testnet",
        kind: decision === "BLOCK_AND_SAVE" ? "SAVINGS" : "PAYMENT",
        txId: "MOCK",
        url: "https://hashscan.io/testnet/transaction/MOCK",
      },
    ],
    hcsSequence: history.length + 1,
    approval: approvals.get(id),
    createdAt: new Date().toISOString(),
  };
}

function stats(ens: string): UserStats {
  const mine = history.filter((d) => d.requestId); // mock: all users share history
  const decisions: Record<Decision, number> = { ALLOW: 0, BLOCK_AND_SAVE: 0, NEEDS_APPROVAL: 0 };
  for (const d of mine) decisions[d.decision]++;
  const savedTotalInr = decisions.BLOCK_AND_SAVE * 600;
  const savedTotalHbar = Math.round((savedTotalInr / HBAR_INR_RATE) * 100) / 100;
  const savedTotalUsdc = Math.round(savedTotalHbar * 2.12 * 100) / 100; // mock: ~2.12 USDC per HBAR
  return { ensName: ens, savedTotalInr, savedTotalHbar, savedTotalUsdc, decisions };
}

const server = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") return res.end();

  const url = new URL(req.url ?? "/", "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean);

  if (req.method === "POST" && url.pathname === "/decide") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const d = decide(JSON.parse(body) as DecisionRequest);
    history.unshift(d);
    return res.end(JSON.stringify(d));
  }
  if (req.method === "GET" && parts[0] === "approval" && parts[1]) {
    const body: ApprovalResponse = { state: approvals.get(parts[1]) ?? "PENDING" };
    return res.end(JSON.stringify(body));
  }
  if (req.method === "GET" && parts[0] === "history") return res.end(JSON.stringify(history));
  if (req.method === "GET" && parts[0] === "stats" && parts[1]) return res.end(JSON.stringify(stats(parts[1])));
  if (req.method === "GET" && parts[0] === "verify" && parts[1]) {
    const v: VerifyResponse = { requestId: parts[1], matches: true, hcsUrl: "https://hashscan.io/testnet/transaction/MOCK" };
    return res.end(JSON.stringify(v));
  }
  if (req.method === "GET" && parts[0] === "features") return res.end(JSON.stringify(features()));
  if (req.method === "GET" && parts[0] === "log") {
    const entries: LogEntry[] = history.map((d) => ({
      sequence: d.hcsSequence ?? 0,
      consensusTimestamp: d.createdAt,
      commitment: { v: 1, requestId: d.requestId, commitment: "mock", timestamp: d.createdAt },
    }));
    return res.end(JSON.stringify(entries));
  }

  if (req.method === "GET" && parts[0] === "market" && parts[1]) {
    const demo = url.searchParams.get("demo") === "1";
    const m: MarketSnapshot = {
      token: parts[1].toUpperCase(), quote: "USDC", priceNow: 3000, priceChangePct2h: demo ? 25 : 1.2, volatility: 0.35,
      poolAddress: "0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640", poolUrl: "https://etherscan.io/address/0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640",
      source: "uniswap-v3-mainnet", demo: demo || undefined, fetchedAt: new Date().toISOString(),
    };
    return res.end(JSON.stringify(m));
  }
  if (req.method === "POST" && url.pathname === "/users") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const name = String((JSON.parse(body) as { name?: string }).name ?? "");
    if (!/^[a-z0-9-]{3,20}$/.test(name)) { res.statusCode = 400; return res.end(JSON.stringify({ error: "name must be a-z, 0-9, hyphen, 3-20 chars" })); }
    const r: CreateUserResponse = {
      ensName: `${name}.secondthought.eth`,
      spendEnsName: `spend.${name}.secondthought.eth`,
      saveEnsName: `save.${name}.secondthought.eth`,
      rulesHash: "mock",
      promptHash: "mock",
      txs: [{ chain: "sepolia", kind: "ENS", txId: "0xmock", url: "https://sepolia.etherscan.io/tx/0xmock" }],
    };
    return res.end(JSON.stringify(r));
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "not found" }));
});

const port = Number(process.env.MOCK_PORT ?? 8787);
server.listen(port, () => console.log(`mock server on http://localhost:${port}`));
