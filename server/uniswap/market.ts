// Market data for the trade guard: REAL prices read from Uniswap v3 pools on Ethereum mainnet (slot0 + observe() TWAP).
// Testnet prices never move, so this is the "chasing the price" signal. Read-only, no key needed.
import { createPublicClient, http, parseAbi, type Address } from "viem";
import { mainnet } from "viem/chains";
import type { MarketSnapshot } from "../../shared/types.ts";

const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
  "function observe(uint32[] secondsAgos) view returns (int56[] tickCumulatives, uint160[] secondsPerLiquidityCumulativeX128s)",
]);

export interface PoolCfg {
  pool: Address;
  quote: string;
  dec0: number; // decimals of token0
  dec1: number; // decimals of token1
  assetIsToken0: boolean; // is the asset token0 (else token1)
}

// Verified on-chain (factory.getPool on mainnet). Each token's signal comes from its deepest USD/ETH pool.
export const MARKETS: Record<string, PoolCfg> = {
  ETH: { pool: "0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640", quote: "USDC", dec0: 6, dec1: 18, assetIsToken0: false }, // USDC/WETH 0.05%
  UNI: { pool: "0x1d42064Fc4Beb5F8aAF85F4617AE8b3b5B8Bd801", quote: "ETH", dec0: 18, dec1: 18, assetIsToken0: true }, // UNI/WETH 0.3%
  LINK: { pool: "0xa6Cc3C2531FdaA6Ae1A3CA84c2855806728693e8", quote: "ETH", dec0: 18, dec1: 18, assetIsToken0: true }, // LINK/WETH 0.3%
};

export const SEGMENT_SECONDS = 900; // 15 minutes
export const SEGMENTS = 8; // 8 x 15 min = 2 hours
const SECONDS_PER_YEAR = 365 * 24 * 3600;
export const DEMO_CHANGE_PCT = 25;
export const CALM_CHANGE_PCT = 0.5;
export const CALM_VOLATILITY = 0.2;

export const priceAtTick = (tick: number, c: Pick<PoolCfg, "dec0" | "dec1" | "assetIsToken0">): number => {
  const r = Math.pow(1.0001, tick) * Math.pow(10, c.dec0 - c.dec1); // token1 per token0
  return c.assetIsToken0 ? r : 1 / r;
};

// Pure maths. tickCumulatives are from observe([7200, 6300, ..., 0]); currentTick from slot0.
export function analyse(tickCumulatives: bigint[], currentTick: number, c: Pick<PoolCfg, "dec0" | "dec1" | "assetIsToken0">) {
  const prices: number[] = [];
  for (let i = 0; i + 1 < tickCumulatives.length; i++) {
    const avgTick = Number(tickCumulatives[i + 1] - tickCumulatives[i]) / SEGMENT_SECONDS;
    prices.push(priceAtTick(avgTick, c));
  }
  const priceNow = priceAtTick(currentTick, c);
  const priceChangePct2h = (priceNow / prices[0] - 1) * 100;
  const returns = prices.slice(1).map((p, i) => Math.log(p / prices[i]));
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + (r - mean) ** 2, 0) / (returns.length - 1);
  const volatility = Math.sqrt(variance) * Math.sqrt(SECONDS_PER_YEAR / SEGMENT_SECONDS);
  return { priceNow, priceChangePct2h, volatility };
}

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

let client: ReturnType<typeof makeClient> | undefined;
const makeClient = () => createPublicClient({ chain: mainnet, transport: http(process.env.MAINNET_RPC_URL || "https://ethereum-rpc.publicnode.com") });

async function readPool(token: string, c: PoolCfg): Promise<MarketSnapshot> {
  client ??= makeClient();
  const secondsAgos = Array.from({ length: SEGMENTS + 1 }, (_, i) => (SEGMENTS - i) * SEGMENT_SECONDS);
  const [slot0, obs] = await Promise.all([
    client.readContract({ address: c.pool, abi: poolAbi, functionName: "slot0" }),
    client.readContract({ address: c.pool, abi: poolAbi, functionName: "observe", args: [secondsAgos] }),
  ]);
  const a = analyse([...obs[0]], slot0[1], c);
  return {
    token,
    quote: c.quote,
    priceNow: round(a.priceNow, a.priceNow < 1 ? 6 : 2),
    priceChangePct2h: round(a.priceChangePct2h, 2),
    volatility: round(a.volatility, 3),
    poolAddress: c.pool,
    poolUrl: `https://etherscan.io/address/${c.pool}`,
    source: "uniswap-v3-mainnet",
    fetchedAt: new Date().toISOString(),
  };
}

const TTL_MS = 60_000;
const cache = new Map<string, { at: number; snap: MarketSnapshot }>();

// Live read (cached 60 s). If the RPC fails: the last good value (source "cache"), else undefined = no signal.
export async function getMarket(token: string, opts: { demo?: boolean; calm?: boolean; read?: typeof readPool } = {}): Promise<MarketSnapshot | undefined> {
  const t = token.toUpperCase();
  const cfg = MARKETS[t];
  if (!cfg) return undefined;
  const hit = cache.get(t);
  let snap: MarketSnapshot | undefined;
  if (hit && Date.now() - hit.at < TTL_MS) snap = hit.snap;
  else {
    try {
      snap = await (opts.read ?? readPool)(t, cfg);
      cache.set(t, { at: Date.now(), snap });
    } catch (e) {
      console.error(`market ${t}: live read failed (${(e as Error).message.split(/\r?\n/)[0].slice(0, 100)}), ${hit ? "using cached value" : "no signal"}`);
      snap = hit ? { ...hit.snap, source: "cache" } : undefined;
    }
  }
  if (!snap) return undefined;
  if (opts.calm) return { ...snap, priceChangePct2h: CALM_CHANGE_PCT, volatility: CALM_VOLATILITY, demo: true };
  const demo = opts.demo || process.env.DEMO_FOMO === "on";
  return demo ? { ...snap, priceChangePct2h: DEMO_CHANGE_PCT, demo: true } : snap;
}

export const clearMarketCache = () => cache.clear();

// Which token's pool is the signal for a trade: the one being bought, else the one being sold.
export function signalToken(tokenIn?: string, tokenOut?: string): string | undefined {
  return [tokenOut, tokenIn].map((t) => t?.toUpperCase()).find((t) => t && MARKETS[t]);
}
