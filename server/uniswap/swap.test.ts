import { describe, expect, it, vi } from "vitest";

const send = vi.fn(async () => ({ chain: "sepolia", kind: "ENS", txId: "0xabc", url: "u" }));
vi.mock("../ens/client.ts", async (orig) => ({
  ...(await orig<typeof import("../ens/client.ts")>()),
  account: () => ({ address: "0x00000000000000000000000000000000000000aa" }),
  publicClient: () => ({
    simulateContract: async () => ({ result: [100_000_000n] }),
    getTransactionReceipt: async () => ({ logs: [] }),
  }),
  send,
}));

const { swapEthForToken, SWAP_GAS_BUFFER_PCT } = await import("./swap.ts");
const { bufferedGas } = await import("../ens/client.ts");

describe("swap gas limit", () => {
  it("adds 30% to the estimate", () => {
    expect(bufferedGas(200_000n, 30)).toBe(260_000n);
    // The reverted swap had a 265,290 limit and needed more than 258,039; 30% more covers it.
    expect(bufferedGas(265_290n, SWAP_GAS_BUFFER_PCT)).toBe(344_877n);
  });

  it("swapEthForToken sends with the 30% gas buffer", async () => {
    const r = await swapEthForToken("USDC", 0.001);
    expect(r.info.error).toBeUndefined();
    expect(send).toHaveBeenCalledWith("SERVER", expect.objectContaining({ functionName: "exactInputSingle", gasBufferPct: 30 }));
  });
});
