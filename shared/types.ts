// SecondThought shared contract.
// FROZEN: only Shantanu changes this file. Open a `contract-change` issue for changes.

export type Decision = "ALLOW" | "BLOCK_AND_SAVE" | "NEEDS_APPROVAL";
export type RequestKind = "PURCHASE" | "TRADE";
export type ApprovalState = "PENDING" | "APPROVED" | "REFUSED";

export interface UserRules {
  ensName: string; // "shantanu.secondthought.eth"
  monthlyBudget: number; // INR, for display
  perPurchaseLimit: number; // above this -> NEEDS_APPROVAL
  goalName: string;
  goalAmount: number;
  friendEnsName: string;
  rulesHash: string; // must match the ENS text record
}

export interface DecisionRequest {
  kind: RequestKind;
  userEnsName: string;
  amount: number;
  item?: string; // PURCHASE
  merchant?: string; // PURCHASE (or from UPI QR)
  tokenIn?: string; // TRADE
  tokenOut?: string; // TRADE
}

export interface AgentDecision {
  requestId: string;
  decision: Decision;
  spendAgentSays: string;
  saveAgentSays: string;
  finalReason: string;
  txLinks: string[]; // HashScan / Etherscan links
  hcsSequence?: number;
  approval?: ApprovalState;
  createdAt: string; // ISO time
}

export interface UserStats {
  ensName: string;
  savedTotal: number;
  decisions: Record<Decision, number>;
}

// Server endpoints (base URL from env):
// POST /decide              body DecisionRequest -> AgentDecision
// GET  /approval/:requestId                      -> { state: ApprovalState }
// GET  /history/:ensName                         -> AgentDecision[]
// GET  /stats/:ensName                           -> UserStats
export const ENDPOINTS = {
  decide: "/decide",
  approval: (id: string) => `/approval/${id}`,
  history: (ens: string) => `/history/${ens}`,
  stats: (ens: string) => `/stats/${ens}`,
} as const;
