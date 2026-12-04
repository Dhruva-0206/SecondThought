import type {
  AgentDecision,
  ApprovalResponse,
  CreateUserResponse,
  DecisionRequest,
  LogEntry,
  MarketSnapshot,
  UserStats,
  VerifyResponse,
} from "@shared/types";
import { API } from "./config";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, init);
  } catch {
    throw new Error(`Cannot reach the server at ${API}. Is it running?`);
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Server error ${res.status}`);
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
  verify: (id: string) => call<VerifyResponse>(`/verify/${id}`),
  log: () => call<LogEntry[]>("/log"),
  market: (token: string, demo: boolean) => call<MarketSnapshot>(`/market/${token}${demo ? "?demo=1" : ""}`),
};
