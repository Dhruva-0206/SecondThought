// TODO: switch to the shapes in shared/types.ts once contract v2 (PR #25) is merged.
// These match contract v2 exactly.
export interface TxRef {
  chain: "hedera-testnet" | "sepolia";
  kind: "PAYMENT" | "SAVINGS" | "DEFI" | "SWAP" | "HCS";
  txId: string;
  url: string;
}

// commitment = sha256(requestId|decision|amountInr|rulesHash|promptHash|timestamp|salt)
// The salt stays server-side. Never put item or merchant on-chain.
export interface HcsCommitment {
  v: 1;
  requestId: string;
  commitment: string;
  timestamp: string;
}
