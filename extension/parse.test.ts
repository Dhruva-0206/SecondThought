import { expect, test } from "vitest";
// @ts-expect-error classic browser script without types
await import("./parse.js");
const P = (globalThis as any).STParse;

test("reads rupee prices only", () => {
  expect(P.parsePrice("₹1,23,456.50")).toBe(123456.5);
  expect(P.parsePrice("Rs. 450")).toBe(450);
  expect(P.parsePrice("$20.00")).toBeUndefined();
  expect(P.parsePrice("₹0")).toBeUndefined();
});
test("finds the order total, not an item price", () => {
  expect(P.findTotal("Shoes ₹4,000\nDelivery ₹40\nOrder Total:\n₹4,040.00")).toBe(4040);
  expect(P.findTotal("Item total ₹700 To pay ₹812")).toBe(812);
  expect(P.findTotal("Total Amount ₹999 ... Total Payable ₹1,099")).toBe(1099);
  expect(P.findTotal("Shoes ₹4,000")).toBeUndefined();
});
test("matches only real checkout buttons", () => {
  for (const l of ["Place order", "Place Your Order", "Place your order and pay", " Buy\n Now ", "Buy at ₹1,299"]) expect(P.isCheckoutLabel(l)).toBe(true);
  for (const l of ["Buy now, pay later", "Add to cart", "Orders", "Buy again", ""]) expect(P.isCheckoutLabel(l)).toBe(false);
});
test("names the shop", () => {
  expect(P.siteName("www.amazon.in")).toBe("Amazon");
  expect(P.siteName("www.flipkart.com")).toBe("Flipkart");
  expect(P.siteName("localhost")).toBe("Demo shop");
});
