import age from "@rules/demo-rules.json";
import { futureValue, spoken } from "../../server/agents/future";
import { inr } from "@/lib/format";

// The whole product in five seconds: a 1 AM order gets stopped, and what it was worth. The number is the Future You math.
export function Story() {
  const worth = spoken(futureValue(800, age.persona.age));
  return (
    <section className="space-y-4 text-center" aria-label="A 1 AM order gets stopped">
      <div className="card relative mx-auto max-w-sm overflow-hidden text-left">
        <div className="flex items-center justify-between text-xs text-muted"><span>1:07 AM</span><span>Checkout</span></div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="text-sm font-semibold"><span aria-hidden>🌙 </span>Late-night Zomato order</div>
          <div className="text-lg font-bold">₹800</div>
        </div>
        <div className="relative mt-3">
          <div className="story-order rounded-xl bg-rose-500 py-2 text-center text-sm font-bold text-white" aria-hidden>Place order</div>
          <div className="story-stop absolute inset-0 flex items-center justify-center rounded-xl border border-amber-400 bg-amber-950 text-sm font-extrabold uppercase tracking-wide text-amber-300">
            ✋ Stopped · saved instead
          </div>
        </div>
      </div>
      <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
        ₹800 now = <span className="whitespace-nowrap text-emerald-400">{inr(worth)} at 60</span>
      </h1>
      <p className="text-[11px] text-muted">At 12% a year from age {age.persona.age}. An illustration, not a promise.</p>
    </section>
  );
}
