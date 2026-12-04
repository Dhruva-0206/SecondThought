// Live ENS reads in the browser (viem, Sepolia). Nothing here is hard-coded: every value comes from the name's records.
import { createPublicClient, http, parseAbi, sha256, toBytes } from "viem";
import { namehash, normalize } from "viem/ens";
import { sepolia } from "viem/chains";
import rulesConfig from "@rules/demo-rules.json";
import { RESOLVER, SEPOLIA_RPC } from "./config";

export const publicClient = createPublicClient({ chain: sepolia, transport: http(SEPOLIA_RPC), batch: { multicall: true } });
export const nodeOf = (name: string) => namehash(normalize(name));

const textAbi = parseAbi(["function text(bytes32 node, string key) view returns (string)"]);

export async function readText(name: string, key: string): Promise<string> {
  try {
    const v = await publicClient.getEnsText({ name: normalize(name), key });
    if (v) return v;
  } catch {
    /* fall through to the resolver contract */
  }
  return publicClient.readContract({ address: RESOLVER, abi: textAbi, functionName: "text", args: [nodeOf(name), key] });
}

export const USER_KEYS = ["role", "goal", "goalAmountInr", "monthlyBudget", "perPurchaseLimit", "friend", "rulesHash", "hedera.account"] as const;
export const AGENT_KEYS = ["role", "rulesHash", "promptHash", "model", "version", "hedera.account"] as const;
export type Records = Record<string, string>;

export async function readRecords(name: string, keys: readonly string[]): Promise<Records> {
  const values = await Promise.all(keys.map((k) => readText(name, k)));
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
}

// Same canonical JSON as server/src/config.ts, so the browser can recompute rulesHash from the ENS records.
function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

export function computeRulesHash(user: Records): string {
  const { _note, ...config } = rulesConfig as typeof rulesConfig & { _note?: string };
  void _note;
  const rules = {
    monthlyBudget: Number(user.monthlyBudget),
    perPurchaseLimit: Number(user.perPurchaseLimit),
    goalName: user.goal,
    goalAmount: Number(user.goalAmountInr),
    friendEnsName: user.friend,
  };
  return sha256(toBytes(canonicalJson({ ...config, rules })), "hex").replace(/^0x/, "");
}

export const etherscanTx = (h: string) => `https://sepolia.etherscan.io/tx/${h}`;
