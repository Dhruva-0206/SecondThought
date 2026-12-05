import { describe, expect, it } from "vitest";
import { futureTemplate, futureValue, pickFutureLine, spoken } from "./future.ts";

describe("Future You", () => {
  it("grows the amount at 12% a year until 60", () => {
    expect(futureValue(800, 21)).toBe(Math.round(800 * 1.12 ** 39)); // about ₹66,000
    expect(futureValue(800, 60)).toBe(800);
    expect(futureValue(800, 70)).toBe(800); // past 60: no negative years
  });

  it("says one short line with the rounded number", () => {
    expect(spoken(66_446)).toBe(66_000);
    expect(spoken(8_349)).toBe(8_300);
    expect(futureTemplate(800, futureValue(800, 21))).toBe("That ₹800 is ₹66,000 to me at 60.");
  });

  it("keeps the LLM line only when it quotes the real number", () => {
    const v = futureValue(800, 21);
    expect(pickFutureLine("Skip it: ₹800 now is ₹66,000 for me at 60.", 800, v)).toBe("Skip it: ₹800 now is ₹66,000 for me at 60.");
    const exact = `That is ₹${v.toLocaleString("en-IN")} when I am 60.`;
    expect(pickFutureLine(exact, 800, v)).toBe(exact);
    expect(pickFutureLine("That is a lot of money at 60.", 800, v)).toBe("That ₹800 is ₹66,000 to me at 60.");
    expect(pickFutureLine(undefined, 800, v)).toBe("That ₹800 is ₹66,000 to me at 60.");
  });
});
