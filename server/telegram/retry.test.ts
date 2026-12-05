import { afterEach, expect, test, vi } from "vitest";
import { tg } from "./client.ts";

afterEach(() => vi.unstubAllGlobals());

test("a network failure is retried once, polling is not", async () => {
  const f = vi.fn().mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValue(new Response('{"ok":true,"result":1}'));
  vi.stubGlobal("fetch", f);
  expect(await tg("sendMessage", {})).toBe(1);
  expect(f).toHaveBeenCalledTimes(2);
  f.mockReset().mockRejectedValue(new TypeError("fetch failed"));
  await expect(tg("getUpdates", {})).rejects.toThrow("fetch failed");
  expect(f).toHaveBeenCalledTimes(1);
});
