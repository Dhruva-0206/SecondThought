// Uniswap v3 swap on Sepolia: quote with QuoterV2, then exactInputSingle on SwapRouter02 (ETH in, token out).
// The server wallet (SEPOLIA_PRIVATE_KEY) is the trader. amountOutMinimum = quote - 2%. Never throws: errors come back in SwapInfo.
import { decodeEventLog, parseAbi, parseAbiItem, type Address } from "viem";
import type { SwapInfo, TxRef } from "../../shared/types.ts";
import { account, publicClient, send } from "../ens/client.ts";

// Official Uniswap v3 deployments on Sepolia (docs.uniswap.org, checked on-chain with `pnpm uniswap:check`).
export const UNISWAP_SEPOLIA = {
  factory: "0x0227628f3F023bb0B980b67D528571c95c6DaC1c",
  swapRouter02: "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E",
  quoterV2: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3",
  weth9: "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
} as const;

// Tokens with a liquid WETH pool on Sepolia (fee tier = the one with the most liquidity).
export const SEPOLIA_TOKENS: Record<string, { address: Address; decimals: number; fee: number }> = {
  USDC: { address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", decimals: 6, fee: 500 },
  UNI: { address: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", decimals: 18, fee: 3000 },
  LINK: { address: "0x779877A7B0D9E8603169DdbD7836e478b4624789", decimals: 18, fee: 3000 },
  DAI: { address: "0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357", decimals: 18, fee: 3000 },
};

export const MAX_ETH_PER_SWAP = 0.005;
export const SLIPPAGE_PCT = 2;
// A swap right after another one can cross more ticks than estimated and run out of gas (Sepolia tx 0x0a602a…).
export const SWAP_GAS_BUFFER_PCT = 30;

const quoterAbi = parseAbi([
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
]);
const routerAbi = parseAbi([
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) payable returns (uint256 amountOut)",
]);
const transferEvent = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");

export function ethInrRate(): number {
  const rate = Number(process.env.ETH_INR_RATE);
  if (!rate || rate <= 0) throw new Error("Missing or invalid ETH_INR_RATE in .env (INR per 1 ETH).");
  return rate;
}
export const inrToEth = (inr: number) => Math.round((inr / ethInrRate()) * 1e8) / 1e8;

export const canSwap = (tokenIn?: string, tokenOut?: string) => tokenIn?.toUpperCase() === "ETH" && !!tokenOut && !!SEPOLIA_TOKENS[tokenOut.toUpperCase()];

const toUnits = (n: number, d: number) => BigInt(Math.round(n * 10 ** Math.min(d, 8))) * 10n ** BigInt(Math.max(d - 8, 0));
const fromUnits = (n: bigint, d: number) => Math.round((Number(n) / 10 ** d) * 1e6) / 1e6;

export async function swapEthForToken(tokenOut: string, wantedEth: number): Promise<{ txs: TxRef[]; info: SwapInfo }> {
  const sym = tokenOut.toUpperCase();
  const tok = SEPOLIA_TOKENS[sym];
  const amountInEth = Math.min(wantedEth, MAX_ETH_PER_SWAP);
  const info: SwapInfo = { tokenIn: "ETH", tokenOut: sym, amountInEth, quoteOut: 0, minOut: 0, ...(amountInEth < wantedEth ? { capped: true } : {}) };
  try {
    if (!tok) throw new Error(`no Sepolia pool for ETH to ${sym}`);
    const amountIn = BigInt(Math.round(amountInEth * 1e8)) * 10n ** 10n;
    const server = account("SERVER").address;
    const { result } = await publicClient().simulateContract({
      address: UNISWAP_SEPOLIA.quoterV2, abi: quoterAbi, functionName: "quoteExactInputSingle",
      args: [{ tokenIn: UNISWAP_SEPOLIA.weth9, tokenOut: tok.address, amountIn, fee: tok.fee, sqrtPriceLimitX96: 0n }],
    });
    const quote = result[0];
    const minOut = (quote * BigInt(100 - SLIPPAGE_PCT)) / 100n;
    info.quoteOut = fromUnits(quote, tok.decimals);
    info.minOut = fromUnits(minOut, tok.decimals);

    const tx = await send("SERVER", {
      address: UNISWAP_SEPOLIA.swapRouter02, abi: routerAbi, functionName: "exactInputSingle", value: amountIn, gasBufferPct: SWAP_GAS_BUFFER_PCT,
      args: [{ tokenIn: UNISWAP_SEPOLIA.weth9, tokenOut: tok.address, fee: tok.fee, recipient: server, amountIn, amountOutMinimum: minOut, sqrtPriceLimitX96: 0n }],
    });
    const receipt = await publicClient().getTransactionReceipt({ hash: tx.txId as `0x${string}` });
    let out = 0n;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== tok.address.toLowerCase()) continue;
      try {
        const ev = decodeEventLog({ abi: [transferEvent], data: log.data, topics: log.topics });
        if (ev.args.to.toLowerCase() === server.toLowerCase()) out += ev.args.value;
      } catch { /* not a Transfer */ }
    }
    info.actualOut = fromUnits(out, tok.decimals);
    return { txs: [{ ...tx, kind: "SWAP" }], info };
  } catch (e) {
    info.error = (e as Error).message.split(/\r?\n/)[0].slice(0, 200);
    console.error(`uniswap swap failed: ${info.error}`);
    return { txs: [], info };
  }
}
