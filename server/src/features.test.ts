import { expect, test } from "vitest";
import { FEATURE_NAMES } from "../../shared/types.ts";
import { features, flagVar } from "./features.ts";

test("every flag is off by default", () => {
  expect(Object.values(features({}))).toEqual(FEATURE_NAMES.map(() => false));
});
test("a flag turns on only its own feature", () => {
  expect(flagVar("telegramChat")).toBe("FEATURE_TELEGRAM_CHAT");
  const f = features({ FEATURE_TELEGRAM_CHAT: "1", FEATURE_VOICE: "0" });
  expect(f.telegramChat).toBe(true);
  expect(f.voice).toBe(false);
});
