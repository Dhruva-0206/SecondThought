// Future You: the user at 60. What this money could grow to at 12% a year until then.
export const RETIREMENT_AGE = 60;
export const GROWTH = 0.12;

export function futureValue(amountInr: number, age: number): number {
  return Math.round(amountInr * (1 + GROWTH) ** Math.max(0, RETIREMENT_AGE - age));
}

// Spoken numbers are rounded: ₹66,446 -> ₹66,000.
export const spoken = (v: number) => (v >= 10_000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100);
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function futureTemplate(amountInr: number, value: number): string {
  return `That ${inr(amountInr)} is ${inr(spoken(value))} to me at ${RETIREMENT_AGE}.`;
}

// The LLM line is used only if it quotes the real number (exact or rounded); otherwise the template.
export function pickFutureLine(llmLine: string | undefined, amountInr: number, value: number): string {
  const digits = (s: string) => s.replace(/\D/g, "");
  const said = digits(llmLine ?? "");
  const ok = !!llmLine && llmLine.length <= 160 && [value, spoken(value)].some((n) => said.includes(String(n)));
  return ok ? llmLine!.trim() : futureTemplate(amountInr, value);
}
