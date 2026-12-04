// The 3 demo requests, shared by demo:decide and demo.
// Rate is HBAR_INR_RATE=100 (testnet demo rate): 250 INR = 2.5 HBAR, 800 INR = 8 HBAR. A single transfer is capped at 20 HBAR.
import type { DecisionRequest } from "../shared/types.ts";

export const userEnsName = "dhruva.secondthought.eth";
export const requests: [string, DecisionRequest][] = [
  ["Coffee (expect ALLOW)", { kind: "PURCHASE", userEnsName, amount: 250, item: "Coffee", merchant: "Corner Cafe" }],
  ["Late-night Zomato order (expect BLOCK_AND_SAVE)", { kind: "PURCHASE", userEnsName, amount: 800, item: "Late-night Zomato order", merchant: "Zomato" }],
  ["Big purchase (expect NEEDS_APPROVAL)", { kind: "PURCHASE", userEnsName, amount: 20000, item: "Laptop", merchant: "Croma" }],
];
