// Minimal read-only MCP server (JSON-RPC 2.0 over HTTP, POST /mcp). No money moves here: agents can read an
// agent's ENS card, re-verify a decision commitment on Hedera and read the public totals.
import { readText } from "../ens/read.ts";
import { verify } from "./verify.ts";

type Rpc = { jsonrpc?: string; id?: number | string | null; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } };
export type Deps = { readText: typeof readText; verify: typeof verify; stats: () => unknown };

const TOOLS = [
  { name: "get_agent_card", description: "Read a SecondThought agent's public ENS records (description, endpoint, rulesHash, promptHash, model). Name like spend.dhruva.secondthought.eth.", inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
  { name: "verify_decision", description: "Recompute the salted commitment of a decision and check it against the Hedera HCS message.", inputSchema: { type: "object", properties: { requestId: { type: "string" } }, required: ["requestId"] } },
  { name: "get_stats", description: "Public totals: decisions, purchases blocked, money saved (INR), proofs on HCS.", inputSchema: { type: "object", properties: {} } },
];
const CARD_KEYS = ["description", "url", "agent.endpoint", "agent.verify", "agent.payment", "role", "rulesHash", "promptHash", "model"];

async function call(name: string, a: Record<string, unknown>, deps: Deps): Promise<unknown> {
  if (name === "get_stats") return deps.stats();
  if (name === "verify_decision") {
    if (typeof a.requestId !== "string" || !a.requestId) throw new Error("requestId is required");
    return (await deps.verify(a.requestId)) ?? { error: "unknown requestId" };
  }
  if (name === "get_agent_card") {
    if (typeof a.name !== "string" || !/^[a-z0-9.-]+\.secondthought\.eth$/.test(a.name)) throw new Error("name must be a *.secondthought.eth name");
    const rows = await Promise.all(CARD_KEYS.map(async (k) => [k, await deps.readText(a.name as string, k).catch(() => "")] as const));
    return { name: a.name, records: Object.fromEntries(rows.filter(([, v]) => v)) };
  }
  throw new Error(`unknown tool ${name}`);
}

// Returns the JSON-RPC response, or undefined for a notification (HTTP 202, no body).
export async function handleMcp(req: Rpc, deps: Deps): Promise<object | undefined> {
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: req.id ?? null, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: req.id ?? null, error: { code, message } });
  if (req.id === undefined) return undefined;
  switch (req.method) {
    case "initialize": return ok({ protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "secondthought", version: "1.0.0" } });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      try {
        const out = await call(req.params?.name ?? "", req.params?.arguments ?? {}, deps);
        return ok({ content: [{ type: "text", text: JSON.stringify(out) }] });
      } catch (e) {
        return ok({ isError: true, content: [{ type: "text", text: (e as Error).message }] });
      }
    }
    default: return err(-32601, `method not found: ${req.method}`);
  }
}
