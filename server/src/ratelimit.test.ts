import { beforeEach, describe, expect, it } from "vitest";
import { checkDecideLimit, clientIp, decideLimits, resetDecideLimits } from "./ratelimit.ts";

describe("/decide rate limits", () => {
  beforeEach(resetDecideLimits);

  it("limits one IP per hour, then lets it back in", () => {
    const l = { perIpPerHour: 2, perDay: 100 };
    checkDecideLimit("1.1.1.1", 0, l);
    checkDecideLimit("1.1.1.1", 1, l);
    expect(() => checkDecideLimit("1.1.1.1", 2, l)).toThrow(/Too many/);
    checkDecideLimit("2.2.2.2", 2, l);
    checkDecideLimit("1.1.1.1", 3600_001, l);
  });

  it("caps the daily total across IPs", () => {
    const l = { perIpPerHour: 10, perDay: 2 };
    checkDecideLimit("a", 0, l);
    checkDecideLimit("b", 0, l);
    expect(() => checkDecideLimit("c", 0, l)).toThrow(/today's limit/);
  });

  it("reads limits from env, 0 = off", () => {
    expect(decideLimits({ DECIDE_PER_IP_PER_HOUR: "5", DECIDE_PER_DAY: "0" })).toEqual({ perIpPerHour: 5, perDay: 0 });
    expect(decideLimits({ DECIDE_PER_IP_PER_HOUR: "x" })).toEqual({ perIpPerHour: 20, perDay: 300 });
    const off = { perIpPerHour: 0, perDay: 0 };
    for (let i = 0; i < 50; i++) checkDecideLimit("a", 0, off);
  });

  it("takes the first X-Forwarded-For address", () => {
    expect(clientIp("9.9.9.9, 10.0.0.1", "127.0.0.1")).toBe("9.9.9.9");
    expect(clientIp(undefined, "127.0.0.1")).toBe("127.0.0.1");
  });
});
