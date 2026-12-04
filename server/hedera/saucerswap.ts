// SaucerSwap V2 (testnet): quote with QuoterV2, then swap exact HBAR in -> USDC out via SwapRouter.
// Docs: https://docs.saucerswap.finance/developers/v2/swap/swap-hbar-for-tokens
//
// Who signs: USER. The router takes the HBAR as the transaction value from the account that
// signs, and SAVINGS holds only a small balance. USER sends HBAR to the router and the
// swap recipient is SAVINGS, so the USDC lands in SAVINGS (which is associated with USDC).
import { ContractExecuteTransaction, ContractId, Hbar, type Client } from "@hiero-ledger/sdk";
import { createPublicClient, decodeAbiParameters, decodeFunctionResult, encodeFunctionData, encodePacked, http, parseAbi, type Hex } from "viem";
import { assertWithinCap, hashscanUrl, requireEnv } from "./client.ts";
import { USDC_TOKEN_ID } from "./associate.ts";
import { mirrorTxId } from "./transfer.ts";
import type { TxRef } from "../../shared/types.ts";

export const ROUTER = "0.0.1414040";
export const QUOTER = "0.0.1390002";
export const WHBAR_TOKEN = "0.0.15058";
export const POOL_FEE = 3000; // 0.3%
export const SLIPPAGE_PCT = 2n;
const RPC = "https://testnet.hashio.io/api";
const TINY = 1e8; // tinybars per HBAR

// 0.0.N -> long-zero EVM address (valid for accounts/contracts/tokens without an ECDSA alias).
export const toEvm = (id: string): Hex => `0x${BigInt(id.split(".")[2]).toString(16).padStart(40, "0")}`;

const quoterAbi = parseAbi([
  "function quoteExactInput(bytes path, uint256 amountIn) returns (uint256 amountOut, uint160[] sqrtPriceX96AfterList, uint32[] initializedTicksCrossedList, uint256 gasEstimate)",
]);
const routerAbi = parseAbi([
  "function exactInput((bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum)) payable returns (uint256 amountOut)",
  "function refundETH() payable",
  "function multicall(bytes[] data) payable returns (bytes[] results)",
]);

const path = () => encodePacked(["address", "uint24", "address"], [toEvm(WHBAR_TOKEN), POOL_FEE, toEvm(USDC_TOKEN_ID)]);
const hbarToTiny = (hbar: number) => BigInt(Math.round(hbar * TINY));

export async function quoteHbarToUsdc(amountHbar: number): Promise<bigint> {
  const rpc = createPublicClient({ transport: http(RPC) });
  const { result } = await rpc.simulateContract({
    address: toEvm(QUOTER),
    abi: quoterAbi,
    functionName: "quoteExactInput",
    args: [path(), hbarToTiny(amountHbar)],
  });
  return result[0]; // USDC, 6 decimals
}

export interface SwapResult {
  tx: TxRef;
  quoteUsdc: number;
  minUsdc: number;
  actualUsdc?: number; // from the contract result; undefined if it could not be decoded
}

// `userClient` must have USER as operator.
export async function swapHbarForUsdc(userClient: Client, amountHbar: number): Promise<SwapResult> {
  assertWithinCap(amountHbar);
  const quote = await quoteHbarToUsdc(amountHbar);
  if (quote === 0n) throw new Error("SaucerSwap quote is 0");
  const minOut = (quote * (100n - SLIPPAGE_PCT)) / 100n; // quote minus 2%
  const amountIn = hbarToTiny(amountHbar);

  const swapCall = encodeFunctionData({
    abi: routerAbi,
    functionName: "exactInput",
    args: [{
      path: path(),
      recipient: toEvm(requireEnv("HEDERA_SAVINGS_ID")),
      deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
      amountIn,
      amountOutMinimum: minOut,
    }],
  });
  const refundCall = encodeFunctionData({ abi: routerAbi, functionName: "refundETH" });
  const data = encodeFunctionData({ abi: routerAbi, functionName: "multicall", args: [[swapCall, refundCall]] });

  const resp = await new ContractExecuteTransaction()
    .setContractId(ContractId.fromString(ROUTER))
    .setGas(1_000_000)
    .setPayableAmount(Hbar.fromTinybars(amountIn.toString()))
    .setFunctionParameters(Buffer.from(data.slice(2), "hex"))
    .execute(userClient);
  const record = await resp.getRecord(userClient); // throws if the contract call reverted
  const txId = mirrorTxId(resp.transactionId);

  let actualUsdc: number | undefined;
  try {
    const results = decodeFunctionResult({
      abi: routerAbi,
      functionName: "multicall",
      data: `0x${Buffer.from(record.contractFunctionResult!.asBytes()).toString("hex")}`,
    }) as readonly Hex[];
    actualUsdc = Number(decodeAbiParameters([{ type: "uint256" }], results[0])[0]) / 1e6;
  } catch { /* amount unknown; the balance on the mirror node still shows it */ }

  return {
    tx: { chain: "hedera-testnet", kind: "DEFI", txId, url: hashscanUrl("transaction", txId) },
    quoteUsdc: Number(quote) / 1e6,
    minUsdc: Number(minOut) / 1e6,
    actualUsdc,
  };
}
