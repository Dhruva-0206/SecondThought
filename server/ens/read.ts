// Live ENS reads for the server. Cached for at most 30 s.
import { parseAbi, type Address } from "viem";
import { approvalRecordKey, type ApprovalState, type UserRules } from "../../shared/types.ts";
import { rulesHash } from "../src/config.ts";
import { ADDR, registryAbi } from "./abi.ts";
import { nodeOf } from "./names.ts";
import { publicClient } from "./client.ts";

const textAbi = parseAbi(["function text(bytes32 node, string key) view returns (string)"]);
const RULES_TTL_MS = 30_000;
const APPROVAL_TTL_MS = 3_000; // short, so the friend's answer shows up fast

const cache = new Map<string, { at: number; v: unknown }>();
async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.v as T;
  const v = await load();
  cache.set(key, { at: Date.now(), v });
  return v;
}

async function resolverOf(name: string): Promise<Address | undefined> {
  const r = await publicClient().readContract({ address: ADDR.registry, abi: registryAbi, functionName: "resolver", args: [nodeOf(name)] });
  return r === "0x0000000000000000000000000000000000000000" ? undefined : r;
}

export async function readText(name: string, key: string, ttl = RULES_TTL_MS): Promise<string> {
  return cached(`${name}|${key}`, ttl, async () => {
    const resolver = await resolverOf(name);
    if (!resolver) return "";
    return publicClient().readContract({ address: resolver, abi: textAbi, functionName: "text", args: [nodeOf(name), key] });
  });
}

export class UnknownEnsUser extends Error {}

// UserRules from the user's ENS text records, plus whether they hash to the rulesHash record.
export async function loadUserRules(ensName: string): Promise<{ rules: UserRules; rulesVerified: boolean }> {
  const [role, budget, limit, goal, goalAmount, friend, record] = await Promise.all(
    ["role", "monthlyBudget", "perPurchaseLimit", "goal", "goalAmountInr", "friend", "rulesHash"].map((k) => readText(ensName, k)),
  );
  if (role !== "user") throw new UnknownEnsUser(`${ensName} has no SecondThought user records on ENS`);
  const rules: UserRules = {
    ensName,
    monthlyBudget: Number(budget),
    perPurchaseLimit: Number(limit),
    goalName: goal,
    goalAmount: Number(goalAmount),
    friendEnsName: friend,
    rulesHash: record,
  };
  return { rules, rulesVerified: rulesHash(rules) === record };
}

export async function readApproval(ensName: string, requestId: string): Promise<ApprovalState> {
  const v = await readText(ensName, approvalRecordKey(requestId), APPROVAL_TTL_MS);
  return v === "APPROVED" || v === "REFUSED" ? v : "PENDING";
}
