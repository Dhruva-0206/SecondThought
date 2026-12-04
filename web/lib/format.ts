export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const short = (s: string, a = 6, b = 4) => (s.length > a + b + 1 ? `${s.slice(0, a)}…${s.slice(-b)}` : s);

// Per-browser memory of what was bought (the server also returns item/amountInr; this covers older decisions).
export function rememberPurchase(id: string, meta: { item: string; amountInr: number }) {
  try { localStorage.setItem(`st.purchase.${id}`, JSON.stringify(meta)); } catch { /* storage may be blocked */ }
}
export function recallPurchase(id: string): { item: string; amountInr: number } | undefined {
  try { const v = localStorage.getItem(`st.purchase.${id}`); return v ? JSON.parse(v) : undefined; } catch { return undefined; }
}
