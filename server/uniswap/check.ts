// pnpm uniswap:check -> verifies the Uniswap addresses and pools on-chain (read-only). Run before trusting the constants.
import { parseAbi, zeroAddress } from "viem";
import { publicClient } from "../ens/client.ts";
import { MARKETS } from "./market.ts";
import { SEPOLIA_TOKENS, UNISWAP_SEPOLIA } from "./swap.ts";

const c = publicClient();
for (const [name, a] of Object.entries(UNISWAP_SEPOLIA)) {
  const code = await c.getCode({ address: a });
  console.log(`${code && code.length > 2 ? "OK " : "MISSING"} sepolia ${name} ${a}`);
}
const factory = parseAbi(["function getPool(address,address,uint24) view returns (address)"]);
const pool = parseAbi(["function liquidity() view returns (uint128)"]);
for (const [sym, t] of Object.entries(SEPOLIA_TOKENS)) {
  const p = await c.readContract({ address: UNISWAP_SEPOLIA.factory, abi: factory, functionName: "getPool", args: [UNISWAP_SEPOLIA.weth9, t.address, t.fee] });
  const liq = p === zeroAddress ? 0n : await c.readContract({ address: p, abi: pool, functionName: "liquidity" });
  console.log(`${liq > 0n ? "OK " : "NO LIQUIDITY"} sepolia WETH/${sym} fee ${t.fee} pool ${p} liquidity ${liq}`);
}
for (const [sym, m] of Object.entries(MARKETS)) console.log(`mainnet signal ${sym}: pool ${m.pool} (priced in ${m.quote}), checked by market reads`);
