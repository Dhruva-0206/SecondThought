import { describe, expect, it } from "vitest";
import { approvalButtons, approvalText, parseCallback } from "./client.ts";

const id = "842d9d7b-1c2e-4f5a-9b8c-0d1e2fbd1499";

describe("telegram friend messages", () => {
  it("formats the approval request", () => {
    expect(approvalText("dhruva.secondthought.eth", { item: "Laptop", amountInr: 20000, saveAgentSays: "Above your limit." }))
      .toBe("dhruva.secondthought.eth wants Laptop for ₹20,000. Save agent says: Above your limit.");
  });

  it("round-trips the button data and fits Telegram's 64-byte limit", () => {
    const [[approve, refuse]] = approvalButtons(id).inline_keyboard;
    expect(Buffer.byteLength(approve.callback_data)).toBeLessThanOrEqual(64);
    expect(parseCallback(approve.callback_data)).toEqual({ requestId: id, value: "APPROVED" });
    expect(parseCallback(refuse.callback_data)).toEqual({ requestId: id, value: "REFUSED" });
  });

  it("rejects anything else", () => {
    for (const bad of [undefined, "", "A:", "X:" + id, "A:" + id + "x", "A:../../etc"]) expect(parseCallback(bad)).toBeNull();
  });
});
