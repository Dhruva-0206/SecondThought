// SecondThought shared contract (v14: telegram chat; the unbuilt yield flag removed).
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
  demoCalm?: boolean; // TRADE, judge mode (demo account only): calm market (+0.5%, 20% volatility) and no trade-frequency flag, so an allowed Uniswap swap can be shown on demand
  demoFomo?: boolean; // TRADE, demo mode: force a +25% 2h price change so "chasing the price" can be shown on demand
}

// Real market data the agents saw for a TRADE: read from a Uniswap v3 pool on Ethereum mainnet.
export interface MarketSnapshot {
  token: string; // asset the signal is about, e.g. "ETH"
  quote: string; // what it is priced in, e.g. "USDC" (or "ETH" for UNI/LINK)
  priceNow: number; // in quote units
  priceChangePct2h: number; // change over about 2 hours, from the pool's TWAP oracle
  volatility: number; // annualised standard deviation of 15-minute returns, as a fraction (0.5 = 50%)
  poolAddress: string;
  poolUrl: string; // Etherscan link
  source: "uniswap-v3-mainnet" | "cache"; // "cache" = last good value, the live read failed
  demo?: boolean; // true when the +25% demo override was applied
  fetchedAt: string; // ISO time
}

// The Sepolia swap that executed an approved/allowed TRADE (Uniswap v3 SwapRouter02).
export interface SwapInfo {
  tokenIn: string; // always "ETH" on Sepolia (the server wallet pays)
  tokenOut: string;
  amountInEth: number;
  quoteOut: number; // QuoterV2 quote
  minOut: number; // quote minus 2% slippage
  actualOut?: number; // from the receipt
  capped?: boolean; // amount was cut to the per-swap cap
  error?: string; // swap failed; the decision still returned
}

// One on-chain transaction produced by a decision.
export interface TxRef {
  chain: "hedera-testnet" | "sepolia";
  kind: "PAYMENT" | "SAVINGS" | "DEFI" | "SWAP" | "HCS" | "ENS" | "SCHEDULE";
  txId: string;
  url: string; // HashScan / Etherscan link
}

// Cooling-off: after BLOCK_AND_SAVE the user may "buy anyway" once a wait is over. A Hedera scheduled transaction
// (wait_for_expiry) pays at executesAt unless the user cancels it first (ScheduleDelete). Start and cancel are logged on HCS.
// POST /cooloff/:requestId starts it, POST /cooloff/:requestId/cancel cancels, GET /cooloff/:requestId refreshes the state.
export type CoolOffState = "WAITING" | "EXECUTED" | "CANCELLED" | "FAILED";
export interface CoolOff {
  scheduleId: string; // Hedera schedule, e.g. 0.0.123
  scheduleUrl: string; // HashScan
  executesAt: string; // ISO time the payment runs
  amountHbar: number; // capped at 20 HBAR like every payment
  state: CoolOffState;
  txs: TxRef[]; // ScheduleCreate + HCS start; then the payment, or ScheduleDelete + HCS cancel
  note?: string;
}

// What happened after the friend answered a NEEDS_APPROVAL request.
export interface ApprovalOutcome {
  result: "EXECUTED" | "REFUSED" | "FAILED"; // EXECUTED = the purchase was paid / the trade was swapped
  txs: TxRef[]; // the payment (Hedera) or the Uniswap swap (Sepolia), plus the final HCS commitment
  amountHbar?: number; // PURCHASE: HBAR actually paid
  capped?: boolean; // demo cap: less than the full amount moved (20 HBAR per payment, 0.005 ETH per swap)
  note?: string; // plain-language explanation, e.g. the cap
  finalHcsSequence?: number; // topic sequence of the final-outcome commitment; /verify/<requestId>:approved checks it
}

export interface AgentDecision {
  requestId: string;
  decision: Decision;
  spendAgentSays: string;
  saveAgentSays: string;
  finalReason: string;
  futureYouSays?: string; // third agent: the user at 60, one short line with futureValue in it
  futureValue?: number; // INR: amount x 1.12^(60 - age), what this money could grow to by 60
  amountInr?: number; // the request amount, so history and the friend can show it
  item?: string; // what the user wanted to buy/trade. Shown to the user and their friend only, never on-chain or in HCS
  market?: MarketSnapshot; // TRADE: the pool data the agents saw
  swap?: SwapInfo; // TRADE: the Uniswap swap on Sepolia, when one ran
  amountHbar?: number; // amount converted at decision time
  usdcOut?: number; // USDC received into savings (BLOCK_AND_SAVE swap); absent if the fallback transfer ran
  txs: TxRef[];
  hcsSequence?: number;
  approval?: ApprovalState;
  outcome?: ApprovalOutcome; // set once the friend has answered and the server acted (or not)
  cooloff?: CoolOff; // BLOCK_AND_SAVE purchases only, once the user chose "buy anyway after cooling-off"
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
  ): Promise<Pick<AgentDecision, "decision" | "spendAgentSays" | "saveAgentSays" | "finalReason" | "futureYouSays" | "futureValue">>;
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
  outcome?: ApprovalOutcome; // the first time APPROVED is seen, the server executes once and returns it here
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

// Feature flags, all OFF by default (server env FEATURE_<NAME>). GET /features.
export const FEATURE_NAMES = ["extension", "voice", "screenshot", "telegramChat", "wrapped", "score"] as const;
export type FeatureName = (typeof FEATURE_NAMES)[number];
export type Features = Record<FeatureName, boolean>;

// POST /cart (flag screenshot): what the vision model read in a cart screenshot. The user confirms it, then POST /decide.
export interface CartReading {
  item: string;
  merchant?: string;
  amount?: number; // INR; absent when no rupee price is visible
}

// Server endpoints (base URL from env):
// POST /decide              body DecisionRequest -> AgentDecision
// GET  /approval/:requestId                      -> ApprovalResponse
// GET  /history/:ensName                         -> AgentDecision[]
// GET  /stats/:ensName                           -> UserStats
// GET  /verify/:requestId                        -> VerifyResponse
// GET  /log                                      -> LogEntry[]
// GET  /features                                 -> Features
// POST /cart                body { image: data URL } -> CartReading (404 flag off, 400/413 bad picture, 422 no purchase, 429)
// GET  /market/:token                            -> MarketSnapshot (404 if no signal; ?demo=1 forces +25%)
// POST /users               body CreateUserRequest -> CreateUserResponse (400 invalid name, 409 taken, 429 rate limit)
export const ENDPOINTS = {
  decide: "/decide",
  approval: (id: string) => `/approval/${id}`,
  history: (ens: string) => `/history/${ens}`,
  stats: (ens: string) => `/stats/${ens}`,
  verify: (id: string) => `/verify/${id}`,
  log: "/log",
  features: "/features",
  cart: "/cart",
  users: "/users",
  market: (token: string) => `/market/${token}`,
} as const;
