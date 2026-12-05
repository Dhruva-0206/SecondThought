import { describe, expect, it } from "vitest";
import { demoFriendGate, isDemoCalm } from "./demo.ts";

const open = (ensName: string) => ({ ensName, decision: { decision: "NEEDS_APPROVAL" } });

describe("demo friend gate", () => {
  it("lets the demo account answer an open request", () => {
    expect(demoFriendGate(open("dhruva.secondthought.eth"))).toBeUndefined();
  });
  it("returns 403 for any other account", () => {
    expect(demoFriendGate(open("alice.secondthought.eth"))?.status).toBe(403);
  });
  it("returns 404 for an unknown request and 400 for a closed one", () => {
    expect(demoFriendGate(undefined)?.status).toBe(404);
    expect(demoFriendGate({ ensName: "dhruva.secondthought.eth", decision: { decision: "NEEDS_APPROVAL", outcome: {} } })?.status).toBe(400);
  });
});

describe("demo calm market", () => {
  it("only applies to the demo account", () => {
    expect(isDemoCalm({ demoCalm: true, userEnsName: "dhruva.secondthought.eth" })).toBe(true);
    expect(isDemoCalm({ demoCalm: true, userEnsName: "alice.secondthought.eth" })).toBe(false);
    expect(isDemoCalm({ userEnsName: "dhruva.secondthought.eth" })).toBe(false);
  });
});
