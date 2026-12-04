// HCS: one topic (submit key = SAVE_AGENT) and hashed commitments. The reader comes later (#6).
import { createHash } from "node:crypto";
import { Client, TopicCreateTransaction, TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import { ecdsaKey, hashscanUrl, requireEnv } from "./client.ts";
import { mirrorTxId } from "./transfer.ts";
import type { HcsCommitment, TxRef } from "./types.ts";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export interface CommitmentInput {
  requestId: string;
  decision: string;
  amountInr: number;
  rulesHash: string;
  promptHash: string;
  timestamp: string;
}

// commitment = sha256(requestId|decision|amountInr|rulesHash|promptHash|timestamp|salt)
// The salt stays server-side (HEDERA_COMMIT_SALT). Item and merchant are never included.
export function makeCommitment(i: CommitmentInput, salt: string): HcsCommitment {
  const commitment = sha256(
    [i.requestId, i.decision, i.amountInr, i.rulesHash, i.promptHash, i.timestamp, salt].join("|"),
  );
  return { v: 1, requestId: i.requestId, commitment, timestamp: i.timestamp };
}

export async function createTopic(client: Client): Promise<string> {
  const submitKey = ecdsaKey(requireEnv("HEDERA_SAVE_AGENT_KEY")).publicKey;
  const resp = await new TopicCreateTransaction()
    .setTopicMemo("SecondThought decision commitments")
    .setSubmitKey(submitKey)
    .execute(client);
  return (await resp.getReceipt(client)).topicId!.toString();
}

// `saveAgentClient` must have SAVE_AGENT as operator (it holds the submit key).
export async function submitCommitment(
  saveAgentClient: Client,
  topicId: string,
  msg: HcsCommitment,
): Promise<{ tx: TxRef; sequence: number }> {
  const resp = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(JSON.stringify(msg))
    .execute(saveAgentClient);
  const receipt = await resp.getReceipt(saveAgentClient);
  const txId = mirrorTxId(resp.transactionId);
  return {
    sequence: Number(receipt.topicSequenceNumber),
    tx: { chain: "hedera-testnet", kind: "HCS", txId, url: hashscanUrl("transaction", txId) },
  };
}
