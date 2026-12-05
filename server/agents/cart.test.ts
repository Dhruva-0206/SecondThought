import { expect, test } from "vitest";
import { parseCartReply, parseImage, readCart } from "./cart.ts";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

test("accepts only picture data URLs of a sane size", () => {
  expect(parseImage(PNG).mediaType).toBe("image/png");
  for (const bad of [undefined, "https://x/y.png", "data:text/html;base64,AAAA", "data:image/png;base64,<>"]) expect(() => parseImage(bad)).toThrow(/screenshot/);
  expect(() => parseImage(`data:image/png;base64,${"A".repeat(5_000_001)}`)).toThrow(/too large/);
});
test("keeps only a rupee amount in range", () => {
  expect(parseCartReply('sure {"item":"Shoes","merchant":"Myntra","amount":4499,"currency":"INR"}')).toEqual({ item: "Shoes", merchant: "Myntra", amount: 4499 });
  expect(parseCartReply('{"item":"Shoes","merchant":"","amount":40,"currency":"other"}')).toEqual({ item: "Shoes" });
  expect(parseCartReply('{"item":"Shoes","amount":-1,"currency":"INR"}')).toEqual({ item: "Shoes" });
  expect(parseCartReply('{"amount":10}')).toBeUndefined();
  expect(parseCartReply("no json")).toBeUndefined();
});
test("a failing model is a readable error", async () => {
  await expect(readCart(PNG, async () => { throw new Error("boom"); })).rejects.toThrow(/Could not read/);
  await expect(readCart(PNG, async () => "{}")).rejects.toThrow(/No purchase/);
});
