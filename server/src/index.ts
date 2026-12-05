// Real server. Run: pnpm server:dev (port 8788; the mock stays on 8787).
import { createServer } from "node:http";
import type { ApprovalResponse, Decision, DecisionRequest, UserStats } from "../../shared/types.ts";
import { decide } from "./decide.ts";
import { engine } from "../agents/index.ts";
import { log, verify } from "./verify.ts";
import { hbarInrRate } from "./config.ts";
import { allDecisions, decisionById, decisionsFor } from "./store.ts";
import { UnknownEnsUser, readApproval, readText } from "../ens/read.ts";
import { getMarket } from "../uniswap/market.ts";
import { resolveAllFor, resolveApproval } from "./approval.ts";
import { handleMcp } from "./mcp.ts";
import { featureOn, features } from "./features.ts";
import { demoFriendGate } from "./demo.ts";
import { friendAnswer } from "../ens/friend.ts";
import { HttpError, createUser } from "../ens/users.ts";
import { startTelegramBot } from "../telegram/bot.ts";
import { checkDecideLimit, clientIp, hourlyLimiter } from "./ratelimit.ts";
import { MAX_IMAGE_CHARS, readCart } from "../agents/cart.ts";
import { cancelCoolOff, refreshCoolOff, refreshDueCoolOffs, startCoolOff } from "./cooloff.ts";

if (typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(".env"); } catch { /* .env is optional here; hedera/client.ts reports missing vars */ }
}

function stats(ensName: string): UserStats {
  const mine = decisionsFor(ensName);
  const decisions: Record<Decision, number> = { ALLOW: 0, BLOCK_AND_SAVE: 0, NEEDS_APPROVAL: 0 };
  let savedTotalInr = 0;
  let savedTotalHbar = 0;
  let savedTotalUsdc = 0;
  for (const d of mine) {
    decisions[d.decision.decision]++;
    if (d.decision.decision === "BLOCK_AND_SAVE") {
      savedTotalInr += d.amountInr;
      savedTotalHbar += d.decision.amountHbar ?? 0;
      savedTotalUsdc += d.decision.usdcOut ?? 0;
    }
  }
  return { ensName, savedTotalInr, savedTotalHbar: Math.round(savedTotalHbar * 1e4) / 1e4, savedTotalUsdc: Math.round(savedTotalUsdc * 1e6) / 1e6, decisions };
}

// Public totals for the landing page. No names, items or merchants, only counts.
const demoBusy = new Set<string>();
const cartLimit = hourlyLimiter(10, 100);

function globalStats() {
  const all = allDecisions();
  const blocked = all.filter((d) => d.decision.decision === "BLOCK_AND_SAVE");
  return {
    decisions: all.length,
    purchasesBlocked: blocked.length,
    savedInr: blocked.reduce((n, d) => n + d.amountInr, 0),
    onChainProofs: all.filter((d) => d.decision.hcsSequence !== undefined).length,
  };
}

function validate(b: unknown): DecisionRequest {
  const r = b as Partial<DecisionRequest>;
  if (r?.kind !== "PURCHASE" && r?.kind !== "TRADE") throw new Error('kind must be "PURCHASE" or "TRADE"');
  if (typeof r.userEnsName !== "string" || !r.userEnsName) throw new Error("userEnsName is required");
  if (typeof r.amount !== "number" || !(r.amount > 0)) throw new Error("amount (INR) must be a positive number");
  return r as DecisionRequest;
}

const server = createServer(async (req, res) => {
  // Only the web app's origin(s) may call the API from a browser. WEB_ORIGIN is a comma-separated list.
  const allowed = (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",").map((o) => o.trim().replace(/\/$/, ""));
  const origin = req.headers.origin;
  if (origin && allowed.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") return res.end();
  const send = (code: number, body: unknown) => { res.statusCode = code; res.end(JSON.stringify(body)); };

  const url = new URL(req.url ?? "/", "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (req.method === "GET" && url.pathname === "/health") return send(200, { ok: true }); // host health check
    if (req.method === "POST" && url.pathname === "/decide") {
      let body = "";
      for await (const chunk of req) body += chunk;
      let parsed: DecisionRequest;
      try { parsed = validate(JSON.parse(body)); } catch (e) { return send(400, { error: (e as Error).message }); }
      checkDecideLimit(clientIp(req.headers["x-forwarded-for"], req.socket.remoteAddress));
      return send(200, await decide(engine, parsed));
    }
    if (req.method === "POST" && url.pathname === "/cart" && featureOn("screenshot")) {
      cartLimit(clientIp(req.headers["x-forwarded-for"], req.socket.remoteAddress));
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > MAX_IMAGE_CHARS + 1000) return send(413, { error: "That picture is too large. Try a smaller screenshot." });
      }
      let image: unknown;
      try { image = (JSON.parse(body) as { image?: unknown }).image; } catch { return send(400, { error: "body must be JSON {\"image\": \"data:...\"}" }); }
      return send(200, await readCart(image));
    }
    if (req.method === "GET" && parts[0] === "approval" && parts[1]) {
      // Live read of the ENS text record secondthought.approval.<requestId> on the user's name (cached 3 s).
      // The first time it is APPROVED the server pays or swaps once and returns the outcome here.
      const body: ApprovalResponse | undefined = await resolveApproval(parts[1]);
      return body ? send(200, body) : send(404, { error: "unknown requestId" });
    }
    // Cooling-off: POST /cooloff/:id starts the scheduled payment, POST /cooloff/:id/cancel deletes it, GET refreshes its state.
    if (parts[0] === "cooloff" && parts[1]) {
      if (req.method === "POST" && parts.length === 2) return send(200, await startCoolOff(parts[1]));
      if (req.method === "POST" && parts[2] === "cancel") return send(200, await cancelCoolOff(parts[1]));
      if (req.method === "GET" && parts.length === 2) {
        const c = await refreshCoolOff(parts[1]);
        return c ? send(200, c) : send(404, { error: "No cooling-off for this purchase." });
      }
    }
    if (req.method === "GET" && parts[0] === "market" && parts[1]) {
      const m = await getMarket(parts[1], { demo: url.searchParams.get("demo") === "1", calm: url.searchParams.get("demo") === "calm" });
      return m ? send(200, m) : send(404, { error: `no market signal for ${parts[1]}` });
    }
    if (req.method === "POST" && url.pathname === "/users") {
      let body = "";
      for await (const chunk of req) body += chunk;
      let name: unknown;
      try { name = (JSON.parse(body) as { name?: unknown }).name; } catch { return send(400, { error: "body must be JSON {\"name\": \"...\"}" }); }
      return send(200, await createUser(name, clientIp(req.headers["x-forwarded-for"], req.socket.remoteAddress)));
    }
    if (req.method === "GET" && parts[0] === "history" && parts[1]) {
      await resolveAllFor(parts[1]).catch(() => undefined); // never show a stale PENDING after the friend answered
      await refreshDueCoolOffs(parts[1]).catch(() => undefined);
      return send(200, decisionsFor(parts[1]).map((d) => d.decision));
    }
    if (req.method === "POST" && url.pathname === "/mcp") {
      let body = "";
      for await (const chunk of req) body += chunk;
      let rpc;
      try { rpc = JSON.parse(body); } catch { return send(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }); }
      const out = await handleMcp(rpc, { readText, verify, stats: globalStats });
      if (!out) { res.statusCode = 202; return res.end(); }
      return send(200, out);
    }
    if (req.method === "GET" && url.pathname === "/stats") return send(200, globalStats());
    if (req.method === "GET" && url.pathname === "/features") return send(200, features());
    // Demo friend: lets a judge answer for the DEMO account without a wallet or Telegram. Still a real ENS write signed by the friend key.
    if (req.method === "POST" && parts[0] === "demo" && parts[1] === "friend" && parts[2] && (parts[3] === "APPROVED" || parts[3] === "REFUSED")) {
      const d = decisionById(parts[2]);
      const bad = demoFriendGate(d);
      if (bad) return send(bad.status, { error: bad.error });
      if (demoBusy.has(parts[2])) return send(400, { error: "Already answering this request." });
      demoBusy.add(parts[2]);
      try {
        const tx = await friendAnswer(d!.ensName, parts[2], parts[3]);
        return send(200, { tx, ...(await resolveApproval(parts[2], parts[3])) });
      } finally { demoBusy.delete(parts[2]); }
    }
    if (req.method === "GET" && parts[0] === "stats" && parts[1]) return send(200, stats(parts[1]));
    if (req.method === "GET" && parts[0] === "verify" && parts[1]) {
      const v = await verify(parts[1]);
      return v ? send(200, v) : send(404, { error: "unknown requestId" });
    }
    if (req.method === "GET" && parts[0] === "log") return send(200, await log());
    return send(404, { error: "not found" });
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { error: e.message });
    if (e instanceof UnknownEnsUser) return send(404, { error: e.message });
    const first = (e as Error).message.split(/\r?\n/)[0];
    console.error("request failed:", first);
    return send(500, { error: first });
  }
});

const port = Number(process.env.PORT ?? process.env.SERVER_PORT ?? 8788); // hosts like Railway set PORT
hbarInrRate(); // fail fast if the rate is missing
server.listen(port, () => console.log(`real server on http://localhost:${port}`));
startTelegramBot();
