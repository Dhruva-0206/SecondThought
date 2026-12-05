import { expect, test } from "vitest";
import { parseAsk } from "../../shared/ask.ts";

test.each([
  ["Should I buy sneakers for ₹4,500?", "sneakers", 4500],
  ["should i buy a coffee for 250 rupees", "coffee", 250],
  ["Can I order a late-night Zomato order at Rs. 800", "late-night Zomato order", 800],
  ["should I buy an iPhone 15 for 70000", "iPhone 15", 70000],
  ["buy headphones 2.5k", "headphones", 2500],
  ["should I get a laptop worth 1 lakh", "laptop", 100000],
  ["should I buy this for ₹900", "this purchase", 900],
  ["I want to buy shoes that cost 1200", "shoes", 1200],
  ["bro, honestly should I order pizza for 600", "pizza", 600],
])("%s", (q, item, amount) => {
  expect(parseAsk(q)).toEqual({ item, amount });
});

test.each(["should I buy 2 pizzas", "should I buy an iPhone 15?"])("a count or model number is not a price: %s", (q) => {
  expect(parseAsk(q).amount).toBeUndefined();
});

test("no price said", () => {
  expect(parseAsk("Should I buy this?")).toEqual({ item: "this purchase" });
});
