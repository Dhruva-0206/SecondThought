import age from "@rules/demo-rules.json";
import { futureValue, spoken } from "../../server/agents/future";
import { CountUp } from "./Motion";
import { Stamp } from "./Stamp";

// The whole product in three beats: a 1 AM order, the tap, the stop. Then what the money was worth. The number is the Future You math.
export function Story() {
  const worth = spoken(futureValue(800, age.persona.age));
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  return (
    <section className="space-y-8" aria-label="A 1 AM order gets stopped">
      <div className="space-y-5">
        <div className="seq flex items-baseline justify-between text-sm text-muted">
          <span className="num">1:07 AM</span>
          <span>Zomato</span>
        </div>
        <div className="seq flex items-baseline justify-between" style={{ animationDelay: "0.1s" }}>
          <span className="text-xl">Late-night order</span>
          <span className="num text-xl font-semibold">₹800</span>
        </div>
        <div className="relative h-12">
          <div className="seq press absolute inset-0 flex items-center justify-center rounded-full bg-white/10 text-sm font-semibold" style={{ animationDelay: "0.2s, 0.8s" }} aria-hidden>Place order</div>
          <div className="seq absolute inset-0 flex items-center justify-center" style={{ animationDelay: "1.3s" }}>
            <Stamp decision="BLOCK_AND_SAVE" />
          </div>
        </div>
      </div>
      <h1 className="seq text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl" style={{ animationDelay: "1.8s" }}>
        <span className="num">₹800</span> now <span className="text-muted">=</span><br />
        <span className="text-accent"><CountUp from={800} to={worth} ms={1500} delay={1900} format={inr} /> at 60</span>
      </h1>
    </section>
  );
}
