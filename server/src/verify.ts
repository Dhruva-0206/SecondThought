// GET /verify/:requestId and GET /log. These shapes are local to the server for now
// (TODO: propose them for shared/types.ts through a contract-change issue).
import { makeCommitment } from "../hedera/hcs.ts";
import { readTopic, readTopicMessage, type TopicEntry } from "../hedera/hcs.ts";
import { requireEnv } from "../hedera/client.ts";
import { getOpening } from "./store.ts";

export interface VerifyResponse {
  requestId: string;
  matches: boolean;
  hcsUrl: string;
}
export type LogEntry = TopicEntry;

export async function verify(requestId: string): Promise<VerifyResponse | undefined> {
  const o = getOpening(requestId);
  if (!o) return undefined;
  const salt = requireEnv("HEDERA_COMMIT_SALT");
  const expected = makeCommitment(
    { requestId: o.requestId, decision: o.decision, amountInr: o.amountInr, rulesHash: o.rulesHash, promptHash: o.promptHash, timestamp: o.timestamp },
    salt,
  );
  const onChain = await readTopicMessage(o.topicId, o.hcsSequence);
  const matches =
    !!onChain &&
    onChain.commitment.requestId === requestId &&
    onChain.commitment.timestamp === o.timestamp &&
    onChain.commitment.commitment === expected.commitment;
  return { requestId, matches, hcsUrl: o.hcsUrl };
}

export async function log(): Promise<LogEntry[]> {
  return readTopic(requireEnv("HEDERA_TOPIC_ID"));
}

