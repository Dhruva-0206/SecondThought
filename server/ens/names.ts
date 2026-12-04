// Mint names under the parent and set their records. Used by `pnpm ens:setup` and POST /users.
// Subnames are resolver records (ENSIP-10 wildcard on the parent's resolver), so a new user costs one transaction.
import { encodeFunctionData, keccak256, namehash, parseAbi, toBytes, type Address } from "viem";
import type { TxRef } from "../../shared/types.ts";
import { agentConfig, configRulesHash } from "../src/config.ts";
import { promptHash } from "../agents/index.ts";
import { account, env, resolverAddress, send } from "./client.ts";
import { readText } from "./read.ts";

export const PARENT = process.env.ENS_PARENT_NAME || "secondthought.eth";
export const nodeOf = (name: string) => namehash(name);
// ENSv2 token id: labelhash with the low 32 bits (the version counter) zeroed. Fresh names are at version 0.
export const labelId = (label: string) => BigInt(keccak256(toBytes(label))) & ~0xffffffffn;
export const NAME_RE = /^[a-z0-9-]{3,20}$/;
export const RESERVED = new Set(["spend", "save", "shan", "demo", "www", "admin", "friend"]);

// ENSIP-11 coin type for an EVM chain: 0x80000000 | chainId. Hedera testnet = 296.
export const HEDERA_TESTNET_COIN_TYPE = 0x80000000n | 296n;

const resolverAbi = parseAbi([
  "function setText(bytes32 node, string key, string value)",
  "function setAddr(bytes32 node, uint256 coinType, bytes a)",
  "function setFriend(bytes32 node, address friend)",
  "function multicall(bytes[] data) returns (bytes[])",
]);

// A name is taken when it already has a role record. Not cached: a fresh read decides.
export async function isTaken(name: string): Promise<boolean> {
  return (await readText(name, "role", 0)) !== "";
}

// EVM address of a Hedera account, from the mirror node (long-zero or alias).
export async function hederaEvmAddress(accountId: string): Promise<`0x${string}` | undefined> {
  try {
    const r = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/accounts/${accountId}`);
    const j = (await r.json()) as { evm_address?: string };
    return j.evm_address as `0x${string}` | undefined;
  } catch {
    return undefined;
  }
}

type Rec = { name: string; texts: Record<string, string>; addrs?: { coinType: bigint; value: `0x${string}` }[]; friend?: Address };

export async function writeRecords(recs: Rec[]): Promise<TxRef> {
  const calls: `0x${string}`[] = [];
  for (const r of recs) {
    const node = nodeOf(r.name);
    for (const [k, v] of Object.entries(r.texts)) calls.push(encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [node, k, v] }));
    for (const a of r.addrs ?? []) calls.push(encodeFunctionData({ abi: resolverAbi, functionName: "setAddr", args: [node, a.coinType, a.value] }));
    if (r.friend) calls.push(encodeFunctionData({ abi: resolverAbi, functionName: "setFriend", args: [node, r.friend] }));
  }
  return send("SERVER", { address: resolverAddress(), abi: resolverAbi, functionName: "multicall", args: [calls] });
}

// Hedera accounts behind the demo agents (custodial demo: every visitor shares them).
const hederaIds = () => ({
  user: process.env.HEDERA_USER_ID ?? "",
  spend: process.env.HEDERA_SPEND_AGENT_ID ?? "",
  save: process.env.HEDERA_SAVE_AGENT_ID ?? "",
});

export interface UserNames {
  ensName: string;
  spendEnsName: string;
  saveEnsName: string;
  rulesHash: string;
  promptHash: string;
  txs: TxRef[];
}

export function friendAddress(): Address {
  return env("SEPOLIA_FRIEND_ADDRESS") as Address;
}

export const serverAddress = () => account("SERVER").address;

// Creates <name>.<parent>, spend.<name>.<parent>, save.<name>.<parent> with default rules, hashes and the friend role.
export async function createUserNames(name: string): Promise<UserNames> {
  const user = `${name}.${PARENT}`;
  const spend = `spend.${user}`;
  const save = `save.${user}`;
  const r = agentConfig.rules;
  const ids = hederaIds();
  const rulesH = configRulesHash();
  const promptH = promptHash();
  const model = process.env.LLM_MODEL ?? "template";

  const coin = async (id: string) => {
    const a = id ? await hederaEvmAddress(id) : undefined;
    return a ? [{ coinType: HEDERA_TESTNET_COIN_TYPE, value: a }] : [];
  };
  const tx = await writeRecords([
    {
      name: user,
      friend: friendAddress(),
      texts: {
        role: "user",
        goal: r.goalName,
        goalAmountInr: String(r.goalAmount),
        monthlyBudget: String(r.monthlyBudget),
        perPurchaseLimit: String(r.perPurchaseLimit),
        friend: r.friendEnsName,
        rulesHash: rulesH,
        "hedera.account": ids.user,
      },
      addrs: await coin(ids.user),
    },
    {
      name: spend,
      texts: { role: "spend-agent", rulesHash: rulesH, promptHash: promptH, model, version: "1", "hedera.account": ids.spend },
      addrs: await coin(ids.spend),
    },
    {
      name: save,
      texts: { role: "save-agent", rulesHash: rulesH, promptHash: promptH, model, version: "1", "hedera.account": ids.save },
      addrs: await coin(ids.save),
    },
  ]);
  return { ensName: user, spendEnsName: spend, saveEnsName: save, rulesHash: rulesH, promptHash: promptH, txs: [tx] };
}

// The friend's own name, so the "friend" record points at a real ENS name.
export async function createFriendName(label: string): Promise<TxRef> {
  return writeRecords([{ name: `${label}.${PARENT}`, texts: { role: "friend" }, addrs: [{ coinType: 60n, value: friendAddress() }] }]);
}
