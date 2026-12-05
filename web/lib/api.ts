import type {
  AgentDecision,
  ApprovalResponse,
  CartReading,
  CoolOff,
  CreateUserResponse,
  DecisionRequest,
  Features,
  LogEntry,
  MarketSnapshot,
  TxRef,
  UserStats,
  VerifyResponse,
} from "@shared/types";
import { API } from "./config";

// Sepolia writes wait for a block: a friend answer took over 38 s on 6 Dec, so leave room before giving up.
const TIMEOUT_MS = 90_000;

// Every message here is shown to users as-is: no URLs, no stack traces.
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    if ((e as Error).name === "TimeoutError")
      throw new Error(
        init?.method === "POST"
          ? "This is taking longer than usual. It may still go through, so check History before you try again."
          : "This is taking longer than usual. Please try again.",
      );
    throw new Error("Can't reach SecondThought right now. Check your connection and try again.");
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if ((res.status >= 500 && !path.startsWith("/cart")) || (!res.ok && !body.error)) throw new Error("Something went wrong on our side. Please try again.");
  if (!res.ok) throw new Error(body.error);
  return body;
}
const post = (path: string, body: unknown) =>
  call(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  decide: (req: DecisionRequest) => post("/decide", req) as Promise<AgentDecision>,
  createUser: (name: string) => post("/users", { name }) as Promise<CreateUserResponse>,
  approval: (id: string) => call<ApprovalResponse>(`/approval/${id}`),
  history: (ens: string) => call<AgentDecision[]>(`/history/${ens}`),
  stats: (ens: string) => call<UserStats>(`/stats/${ens}`),
  siteStats: () => call<{ decisions: number; purchasesBlocked: number; savedInr: number; onChainProofs: number }>("/stats"),
  demoFriend: (id: string, value: "APPROVED" | "REFUSED") => post(`/demo/friend/${id}/${value}`, {}) as Promise<ApprovalResponse & { tx: TxRef }>,
  verify: (id: string) => call<VerifyResponse>(`/verify/${id}`),
  log: () => call<LogEntry[]>("/log"),
  features: () => call<Features>("/features"),
  readCart: (image: string) => post("/cart", { image }) as Promise<CartReading>,
  cooloffStart: (id: string) => post(`/cooloff/${id}`, {}) as Promise<CoolOff>,
  cooloffCancel: (id: string) => post(`/cooloff/${id}/cancel`, {}) as Promise<CoolOff>,
  cooloff: (id: string) => call<CoolOff>(`/cooloff/${id}`),
  market: (token: string, mode: "real" | "fomo" | "calm") => call<MarketSnapshot>(`/market/${token}${mode === "fomo" ? "?demo=1" : mode === "calm" ? "?demo=calm" : ""}`),
};
