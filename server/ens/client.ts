// Sepolia clients (viem). Keys come from .env and are never printed.
import { createPublicClient, createWalletClient, http, type Abi, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { readFileSync } from "node:fs";
import type { TxRef } from "../../shared/types.ts";

if (typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(".env"); } catch { /* optional */ }
}

export const env = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in .env`);
  return v;
};

let pub: ReturnType<typeof makePublic> | undefined;
const makePublic = () =>
  createPublicClient({ chain: sepolia, transport: http(env("SEPOLIA_RPC_URL")), batch: { multicall: true } });
export const publicClient = () => (pub ??= makePublic());

export type Role = "SERVER" | "FRIEND";
const keyVar: Record<Role, string> = { SERVER: "SEPOLIA_PRIVATE_KEY", FRIEND: "SEPOLIA_FRIEND_PRIVATE_KEY" };
export function account(role: Role) {
  const k = env(keyVar[role]);
  return privateKeyToAccount((k.startsWith("0x") ? k : `0x${k}`) as Hex);
}
const wallets: Partial<Record<Role, ReturnType<typeof makeWallet>>> = {};
const makeWallet = (role: Role) =>
  createWalletClient({ account: account(role), chain: sepolia, transport: http(env("SEPOLIA_RPC_URL")) });
const wallet = (role: Role) => (wallets[role] ??= makeWallet(role));

export const etherscanTx = (hash: string) => `https://sepolia.etherscan.io/tx/${hash}`;
export const etherscanAddress = (a: string) => `https://sepolia.etherscan.io/address/${a}`;

export function resolverAddress(): Address {
  return env("SEPOLIA_RESOLVER_ADDRESS") as Address;
}

export const artifact = (): { abi: Abi; bytecode: Hex } =>
  JSON.parse(readFileSync(new URL("../../contracts/artifacts/SecondThoughtResolver.json", import.meta.url), "utf8"));

// One queue per key, so concurrent requests never reuse a nonce, and a server write never delays the friend's answer.
const queues: Record<Role, Promise<unknown>> = { SERVER: Promise.resolve(), FRIEND: Promise.resolve() };
function enqueue<T>(role: Role, run: () => Promise<T>): Promise<T> {
  const p = queues[role].then(run, run);
  queues[role] = p.catch(() => undefined);
  return p;
}
// The gas limit with `pct` percent headroom on top of the estimate.
export const bufferedGas = (estimate: bigint, pct: number): bigint => (estimate * BigInt(100 + pct)) / 100n;

export function send(
  role: Role,
  { gasBufferPct, ...call }: { address: Address; abi: Abi; functionName: string; args?: readonly unknown[]; value?: bigint; gasBufferPct?: number },
): Promise<TxRef> {
  const run = async (): Promise<TxRef> => {
    const w = wallet(role);
    const { request } = await publicClient().simulateContract({ ...call, account: w.account } as never);
    // Headroom for state that moves between the estimate and the block (an earlier swap shifting the pool's price).
    const gas = gasBufferPct === undefined ? undefined : bufferedGas(await publicClient().estimateContractGas({ ...call, account: w.account } as never), gasBufferPct);
    const hash = await w.writeContract({ ...(request as object), ...(gas ? { gas } : {}) } as never);
    const receipt = await publicClient().waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error(`transaction reverted: ${hash}`);
    return { chain: "sepolia", kind: "ENS", txId: hash, url: etherscanTx(hash) };
  };
  return enqueue(role, run);
}

export async function deployResolver(): Promise<{ address: Address; tx: TxRef }> {
  const w = wallet("SERVER");
  const { abi, bytecode } = artifact();
  const run = async () => {
    const hash = await w.deployContract({ abi, bytecode, args: [] });
    const receipt = await publicClient().waitForTransactionReceipt({ hash });
    if (receipt.status !== "success" || !receipt.contractAddress) throw new Error(`deploy failed: ${hash}`);
    return { address: receipt.contractAddress, tx: { chain: "sepolia", kind: "ENS", txId: hash, url: etherscanTx(hash) } as TxRef };
  };
  return enqueue("SERVER", run);
}

export async function sendEth(to: Address, wei: bigint): Promise<TxRef> {
  const w = wallet("SERVER");
  const run = async (): Promise<TxRef> => {
    const hash = await w.sendTransaction({ to, value: wei });
    await publicClient().waitForTransactionReceipt({ hash });
    return { chain: "sepolia", kind: "ENS", txId: hash, url: etherscanTx(hash) };
  };
  return enqueue("SERVER", run);
}

export async function ethBalance(a: Address): Promise<number> {
  return Number(await publicClient().getBalance({ address: a })) / 1e18;
}
