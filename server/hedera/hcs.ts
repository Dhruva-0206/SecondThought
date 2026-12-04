// HCS: one topic (submit key = SAVE_AGENT), hashed commitments, and a mirror-node reader.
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

// ---- Reader (mirror node) ----
const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";

export interface TopicEntry {
  sequence: number;
  consensusTimestamp: string;
  commitment: HcsCommitment;
}

function parseEntry(m: { sequence_number: number; consensus_timestamp: string; message: string }): TopicEntry | undefined {
  try {
    const body = JSON.parse(Buffer.from(m.message, "base64").toString("utf8")) as HcsCommitment;
    if (body.v !== 1 || typeof body.commitment !== "string") return undefined;
    return { sequence: m.sequence_number, consensusTimestamp: m.consensus_timestamp, commitment: body };
  } catch {
    return undefined; // not one of our commitments
  }
}

// Commitments only, newest first.
export async function readTopic(topicId: string, limit = 100): Promise<TopicEntry[]> {
  const res = await fetch(`${MIRROR}/topics/${topicId}/messages?limit=${limit}&order=desc`);
  if (!res.ok) throw new Error(`Mirror node: topic ${topicId} messages failed (${res.status}).`);
  const body = (await res.json()) as { messages: Parameters<typeof parseEntry>[0][] };
  return body.messages.map(parseEntry).filter((e): e is TopicEntry => !!e);
}

// One message by sequence number. Retries a few times for mirror node lag.
export async function readTopicMessage(topicId: string, sequence: number, tries = 8): Promise<TopicEntry | undefined> {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(`${MIRROR}/topics/${topicId}/messages/${sequence}`);
    if (res.ok) return parseEntry((await res.json()) as Parameters<typeof parseEntry>[0]);
    await new Promise((r) => setTimeout(r, 1500));
  }
  return undefined;
}
