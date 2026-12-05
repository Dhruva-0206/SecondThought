import { describe, expect, it } from "vitest";
import { cooloffSeconds } from "./cooloff.ts";

describe("cooling-off length", () => {
  it("defaults to 24 h and accepts a 2-minute demo", () => {
    expect(cooloffSeconds({})).toBe(86_400);
    expect(cooloffSeconds({ COOLOFF_SECONDS: "120" })).toBe(120);
  });
  it("falls back to 24 h for values Hedera or common sense reject", () => {
    for (const v of ["0", "30", "-5", "abc", String(63 * 86_400)]) expect(cooloffSeconds({ COOLOFF_SECONDS: v })).toBe(86_400);
  });
});
