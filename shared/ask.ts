// "Should I buy sneakers for 4,500 rupees?" -> { item, amount }. Used by voice (web) and the Telegram chat.
export interface Ask {
  item: string;
  amount?: number; // INR; absent when no price was said
}

const UNIT: Record<string, number> = { k: 1_000, thousand: 1_000, lakh: 100_000, lakhs: 100_000, hundred: 100 };
const NUMBER = /(?:(₹|\brs\.?|\binr\b)\s*)?(\d+(?:\.\d+)?)(?:\s*(k|thousand|lakhs?|hundred)\b)?(?:\s*(rupees?|rs\b|bucks|inr\b|₹|\/-))?/gi;
const LEAD = /^(?:.*?\b(?:(?:should|can|may|could|shall) i (?:buy|get|order|purchase)|i (?:want|wanna|need) (?:to )?(?:buy|get|order|purchase)?|is it ok(?:ay)? to (?:buy|get|order))\b|(?:buy|order|get)\b)/i;

// shortcut: prices must be spoken or typed as digits (speech recognition returns digits); word numbers are not read.
export function parseAsk(text: string): Ask {
  const clean = text.replace(/(\d),(?=\d)/g, "$1").replace(/\s+/g, " ").trim();
  // The price is the number marked as money or introduced by "for/at/costs"; else the last number ("iPhone 15 for 70000").
  const found = [...clean.matchAll(NUMBER)].map((m) => ({
    m,
    marked: !!(m[1] || m[3] || m[4]) || /(?:\bfor|\bat|\bworth|\bcosts?|\bcosting|\bprice(?: is| of)?|\bof)\s*$/i.test(clean.slice(0, m.index)),
  }));
  // A bare number is only a price at the very end and from ₹50: "buy 2 pizzas" and "buy an iPhone 15" name no price.
  const bare = found.filter((f) => Number(f.m[2]) >= 50 && /^[\s?!.]*$/.test(clean.slice(f.m.index! + f.m[0].length))).at(-1);
  const hit = found.filter((f) => f.marked).at(-1) ?? bare;
  let amount: number | undefined;
  let rest = clean;
  if (hit) {
    const n = Number(hit.m[2]) * (UNIT[hit.m[3]?.toLowerCase() ?? ""] ?? 1);
    if (n > 0) {
      amount = Math.round(n * 100) / 100;
      rest = `${clean.slice(0, hit.m.index)} ${clean.slice(hit.m.index! + hit.m[0].length)}`;
    }
  }
  const item = rest
    .replace(/\s+/g, " ")
    .trim()
    .replace(LEAD, "")
    .replace(/[?!.]+/g, " ")
    .replace(/\b(?:for|at|worth|(?:(?:which|that|it) )?(?:costs?|costing)|price(?: is| of)?|of)\s*$/i, "")
    .trim()
    .replace(/^(?:a|an|the|some|these|those|this|that|new)\b\s*/i, "")
    .trim()
    .slice(0, 80);
  return { item: !item || /^(it|this|that)$/i.test(item) ? "this purchase" : item, ...(amount ? { amount } : {}) };
}
