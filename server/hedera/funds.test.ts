import { describe, expect, it } from "vitest";
import { topUpSteps } from "./funds.ts";

describe("auto top-up", () => {
  it("splits the refill into transfers within the 20 HBAR cap", () => {
    expect(topUpSteps(0.64)).toEqual([20, 20, 20, 20, 19]);
    expect(topUpSteps(29.5)).toEqual([20, 20, 20, 10]);
    expect(topUpSteps(100)).toEqual([]);
  });
});
