import { describe, expect, it } from "vitest";
import { handleMcp, type Deps } from "./mcp.ts";

const deps: Deps = {
  readText: async (_n, k) => (k === "model" ? "claude-haiku-5-5" : ""),
  verify: async (id) => (id === "abc" ? { requestId: "abc", matches: true, hcsUrl: "u" } : undefined),
  stats: () => ({ decisions: 3 }),
};
const text = (r: any) => JSON.parse(r.result.content[0].text);

describe("mcp", () => {
  it("lists three tools", async () => {
    const r: any = await handleMcp({ id: 1, method: "tools/list" }, deps);
    expect(r.result.tools.map((t: any) => t.name)).toEqual(["get_agent_card", "verify_decision", "get_stats"]);
  });
  it("verifies a decision and reads a card", async () => {
    expect(text(await handleMcp({ id: 2, method: "tools/call", params: { name: "verify_decision", arguments: { requestId: "abc" } } }, deps)).matches).toBe(true);
    expect(text(await handleMcp({ id: 3, method: "tools/call", params: { name: "get_agent_card", arguments: { name: "spend.dhruva.secondthought.eth" } } }, deps)).records.model).toBe("claude-haiku-5-5");
  });
  it("rejects names outside our namespace and ignores notifications", async () => {
    const r: any = await handleMcp({ id: 4, method: "tools/call", params: { name: "get_agent_card", arguments: { name: "vitalik.eth" } } }, deps);
    expect(r.result.isError).toBe(true);
    expect(await handleMcp({ method: "notifications/initialized" }, deps)).toBeUndefined();
  });
});
