import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_CHANGE_PCT, SEGMENTS, SEGMENT_SECONDS, analyse, clearMarketCache, getMarket, priceAtTick, signalToken } from "./market.ts";
import type { MarketSnapshot } from "../../shared/types.ts";

const eth = { dec0: 6, dec1: 18, assetIsToken0: false };
const uni = { dec0: 18, dec1: 18, assetIsToken0: true };
// tickCumulatives for a list of per-segment average ticks.
const cumulative = (ticks: number[]) => {
  const out = [0n];
  for (const t of ticks) out.push(out[out.length - 1] + BigInt(Math.round(t * SEGMENT_SECONDS)));
  return out;
};
const TICK_25 = Math.log(1.25) / Math.log(1.0001); // about 2231 ticks = +25%

describe("analyse", () => {
  it("flat market: no change, no volatility", () => {
    const t = -200000;
    const a = analyse(cumulative(Array(SEGMENTS).fill(t)), t, eth);
    expect(a.priceChangePct2h).toBeCloseTo(0, 6);
    expect(a.volatility).toBeCloseTo(0, 6);
  });
  it("token0 asset: tick up 2231 = price up 25%", () => {
    const t = 100000;
    const ticks = Array(SEGMENTS).fill(t);
    const a = analyse(cumulative(ticks), t + TICK_25, uni);
    expect(a.priceChangePct2h).toBeCloseTo(25, 1);
  });
  it("token1 asset (ETH/USDC): tick DOWN 2231 = price up 25%", () => {
    const t = -200000;
    const a = analyse(cumulative(Array(SEGMENTS).fill(t)), t - TICK_25, eth);
    expect(a.priceChangePct2h).toBeCloseTo(25, 1);
  });
  it("price at tick: the USDC/WETH pool at tick 203000 is about 1500 USDC per ETH", () => {
    const p = priceAtTick(203000, eth);
    expect(p).toBeGreaterThan(1300);
    expect(p).toBeLessThan(1800);
  });
  it("volatility is the annualised stdev of 15-min returns (alternating +-1% moves)", () => {
    const up = Math.log(1.01) / Math.log(1.0001);
    const ticks = [0, up, 0, up, 0, up, 0, up].map((x) => 100000 + x);
    const a = analyse(cumulative(ticks), 100000, uni);
    // returns alternate +ln(1.01), -ln(1.01): sample stdev = 0.00995 * sqrt(7/6) ... times sqrt(35040)
    const r = Math.log(1.01);
    const mean = (r * 4 - r * 3) / 7;
    const sd = Math.sqrt((4 * (r - mean) ** 2 + 3 * (-r - mean) ** 2) / 6);
    expect(a.volatility).toBeCloseTo(sd * Math.sqrt(35040), 2);
  });
});

const fake = (over: Partial<MarketSnapshot> = {}): MarketSnapshot => ({
  token: "ETH", quote: "USDC", priceNow: 3000, priceChangePct2h: 1.5, volatility: 0.3,
  poolAddress: "0x0", poolUrl: "x", source: "uniswap-v3-mainnet", fetchedAt: "t", ...over,
});

describe("getMarket", () => {
  beforeEach(() => { clearMarketCache(); delete process.env.DEMO_FOMO; });
  it("caches a live read for 60 s", async () => {
    let calls = 0;
    const read = async () => { calls++; return fake(); };
    await getMarket("ETH", { read });
    await getMarket("ETH", { read });
    expect(calls).toBe(1);
  });
  it("falls back to the last cached value when the RPC fails, then to no signal", async () => {
    expect(await getMarket("ETH", { read: async () => { throw new Error("rpc down"); } })).toBeUndefined();
    await getMarket("ETH", { read: async () => fake() });
    // force a re-read by clearing only the time: simulate with a failing read after the TTL
    const realNow = Date.now;
    Date.now = () => realNow() + 61_000;
    const s = await getMarket("ETH", { read: async () => { throw new Error("rpc down"); } });
    Date.now = realNow;
    expect(s?.source).toBe("cache");
    expect(s?.priceChangePct2h).toBe(1.5);
  });
  it("demo override forces +25% and labels it", async () => {
    const s = await getMarket("ETH", { read: async () => fake(), demo: true });
    expect(s?.priceChangePct2h).toBe(DEMO_CHANGE_PCT);
    expect(s?.demo).toBe(true);
  });
  it("DEMO_FOMO=on does the same without a flag; the real value stays cached", async () => {
    process.env.DEMO_FOMO = "on";
    expect((await getMarket("ETH", { read: async () => fake() }))?.demo).toBe(true);
    delete process.env.DEMO_FOMO;
    expect((await getMarket("ETH", { read: async () => fake() }))?.priceChangePct2h).toBe(1.5);
  });
  it("unknown token has no signal", async () => {
    expect(await getMarket("PEPE")).toBeUndefined();
  });
});

describe("signalToken", () => {
  it("prefers the token being bought, else the one being sold", () => {
    expect(signalToken("ETH", "UNI")).toBe("UNI");
    expect(signalToken("ETH", "USDC")).toBe("ETH");
    expect(signalToken("USDC", "DAI")).toBeUndefined();
  });
});
