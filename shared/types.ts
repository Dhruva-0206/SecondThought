// SecondThought shared contract (v6).
// Change only through a PR labeled `contract-change` and a message to the team.

export type Decision = "ALLOW" | "BLOCK_AND_SAVE" | "NEEDS_APPROVAL";
export type RequestKind = "PURCHASE" | "TRADE";
export type ApprovalState = "PENDING" | "APPROVED" | "REFUSED";

export interface UserRules {
  ensName: string; // "shantanu.secondthought.eth"
  monthlyBudget: number; // INR, for display
  perPurchaseLimit: number; // INR; above this -> NEEDS_APPROVAL
  goalName: string;
  goalAmount: number; // INR
  friendEnsName: string;
  rulesHash: string; // must match the ENS text record
}

export interface DecisionRequest {
  kind: RequestKind;
  userEnsName: string;
  amount: number; // always INR. The server converts to HBAR with HBAR_INR_RATE.
  item?: string; // PURCHASE
  merchant?: string; // PURCHASE (or from UPI QR)
  tokenIn?: string; // TRADE
  tokenOut?: string; // TRADE
}

// One on-chain transaction produced by a decision.
export interface TxRef {
  chain: "hedera-testnet" | "sepolia";
  kind: "PAYMENT" | "SAVINGS" | "DEFI" | "SWAP" | "HCS" | "ENS";
  txId: string;
  url: string; // HashScan / Etherscan link
}

export interface AgentDecision {
  requestId: string;
  decision: Decision;
  spendAgentSays: string;
  saveAgentSays: string;
  finalReason: string;
  amountInr?: number; // the request amount, so history and the friend can show it
  item?: string; // what the user wanted to buy/trade. Shown to the user and their friend only, never on-chain or in HCS
  amountHbar?: number; // amount converted at decision time
  usdcOut?: number; // USDC received into savings (BLOCK_AND_SAVE swap); absent if the fallback transfer ran
  txs: TxRef[];
  hcsSequence?: number;
  approval?: ApprovalState;
  rulesVerified?: boolean; // sha256 of the rules read from ENS equals the rulesHash text record
  createdAt: string; // ISO time
}

export interface UserStats {
  ensName: string;
  savedTotalInr: number;
  savedTotalHbar: number;
  savedTotalUsdc: number; // USDC received from savings swaps
  decisions: Record<Decision, number>;
}

// Input the server gives the agent module besides the request and rules.
export interface DecisionContext {
  budgetLeftInr: number;
  goalProgressInr: number;
  recentDecisions: AgentDecision[];
  priceChangePct?: number; // TRADE
  volatility?: number; // TRADE; fraction, e.g. 0.5 = 50%
  // Rule-layer inputs the server counts from its store (the engine has no history of its own):
  tradesThisWeek?: number; // TRADE decisions in the last 7 days
  categoryCountsThisWeek?: Record<string, number>; // PURCHASE decisions per category in the last 7 days
}

// The agent module (server/agents). The server calls it, then does the money moves.
export interface AgentEngine {
  decide(
    req: DecisionRequest,
    rules: UserRules,
    ctx: DecisionContext,
  ): Promise<Pick<AgentDecision, "decision" | "spendAgentSays" | "saveAgentSays" | "finalReason">>;
}

// Message posted to the HCS topic for each decision.
// commitment = sha256(requestId|decision|amountInr|rulesHash|promptHash|timestamp|salt)
// The salt stays server-side. Never put item or merchant on-chain.
export interface HcsCommitment {
  v: 1;
  requestId: string;
  commitment: string;
  timestamp: string; // ISO time
}

// Friend approval: an ENS text record on the user's name.
// Key = approvalRecordKey(requestId). Value = "APPROVED" | "REFUSED". No record = PENDING.
// The friend writes it on ENS. The server only reads it (there is no write endpoint).
export const APPROVAL_RECORD_PREFIX = "secondthought.approval.";
export const approvalRecordKey = (requestId: string) => `${APPROVAL_RECORD_PREFIX}${requestId}`;
export type ApprovalRecordValue = Exclude<ApprovalState, "PENDING">;

// Response of GET /approval/:requestId (reads the ENS record above).
export interface ApprovalResponse {
  state: ApprovalState;
}

// GET /verify/:requestId: recomputes a commitment from the private opening and compares it with the HCS message.
export interface VerifyResponse {
  requestId: string;
  matches: boolean;
  hcsUrl: string; // HashScan link of the HCS message
}

// GET /log: one HCS topic message with a commitment (newest first). Never contains item or merchant.
export interface LogEntry {
  sequence: number;
  consensusTimestamp: string;
  commitment: HcsCommitment;
}

// POST /users: self-serve. The server mints <name>.secondthought.eth plus spend./save. subnames
// (custodial: the server pays gas, the visitor needs no wallet).
export interface CreateUserRequest {
  name: string; // a-z, 0-9, hyphen, 3-20 chars
}
export interface CreateUserResponse {
  ensName: string; // use it as DecisionRequest.userEnsName
  spendEnsName: string;
  saveEnsName: string;
  rulesHash: string;
  promptHash: string;
  txs: TxRef[]; // Sepolia transactions, with Etherscan links
}

// Server endpoints (base URL from env):
// POST /decide              body DecisionRequest -> AgentDecision
// GET  /approval/:requestId                      -> ApprovalResponse
// GET  /history/:ensName                         -> AgentDecision[]
// GET  /stats/:ensName                           -> UserStats
// GET  /verify/:requestId                        -> VerifyResponse
// GET  /log                                      -> LogEntry[]
// POST /users               body CreateUserRequest -> CreateUserResponse (400 invalid name, 409 taken, 429 rate limit)
export const ENDPOINTS = {
  decide: "/decide",
  approval: (id: string) => `/approval/${id}`,
  history: (ens: string) => `/history/${ens}`,
  stats: (ens: string) => `/stats/${ens}`,
  verify: (id: string) => `/verify/${id}`,
  log: "/log",
  users: "/users",
} as const;
