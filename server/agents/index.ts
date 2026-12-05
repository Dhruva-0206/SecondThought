// The decision engine: rule layer (baseline) + Spend/Save LLM debate (stricter only) + template fallback.
import type { AgentEngine, DecisionContext, DecisionRequest, UserRules } from "../../shared/types.ts";
import { agentConfig, configRulesHash } from "../src/config.ts";
import { applyStricterOnly, askLlm, promptHash, provider, type LlmOutput } from "./llm.ts";
import { applyRules, categorize } from "./rules.ts";
import { friendName, templateText, type Facts } from "./templates.ts";
import { signalToken } from "../uniswap/market.ts";
import { futureValue, pickFutureLine } from "./future.ts";

export { configRulesHash as rulesHash, promptHash };
export const categoryOf = (req: DecisionRequest) => (req.kind === "PURCHASE" ? categorize(req, agentConfig) : undefined);

export function createEngine(ask: (f: Facts) => Promise<LlmOutput | undefined> = askLlm, now: () => Date = () => new Date()): AgentEngine {
  return {
    async decide(req: DecisionRequest, rules: UserRules, ctx: DecisionContext) {
      const { decision: baseline, flags } = applyRules(req, rules, ctx, agentConfig, now());
      const future = futureValue(req.amount, agentConfig.persona.age);
      const facts: Facts = {
        request: { kind: req.kind, amount: req.amount, item: req.item, merchant: req.merchant, tokenIn: req.tokenIn, tokenOut: req.tokenOut },
        persona: agentConfig.persona,
        limits: {
          perPurchaseLimitInr: rules.perPurchaseLimit,
          monthlyBudgetInr: rules.monthlyBudget,
          goalName: rules.goalName,
          goalAmountInr: rules.goalAmount,
          friend: friendName(rules),
        },
        budgetLeftInr: ctx.budgetLeftInr,
        goalProgressInr: ctx.goalProgressInr,
        flags,
        baseline,
        futureValueInr: future,
        market:
          req.kind === "TRADE" && ctx.priceChangePct !== undefined
            ? { token: signalToken(req.tokenIn, req.tokenOut) ?? "?", priceChangePct2h: ctx.priceChangePct, volatilityAnnualised: ctx.volatility, windowHours: 2 }
            : undefined,
      };

      const llm = await ask(facts); // undefined = no key, failure, or over 8 s
      const decision = applyStricterOnly(baseline, llm?.suggested);
      const template = templateText(facts, decision);
      console.log(`engine: baseline ${baseline} [${flags.join(",")}] llm=${llm ? provider() : "template"} final ${decision}`);

      const futureYou = { futureValue: future, futureYouSays: pickFutureLine(llm?.futureYouSays, req.amount, future) };
      if (!llm) return { decision, ...template, ...futureYou };
      return {
        decision,
        spendAgentSays: llm.spendAgentSays,
        saveAgentSays: llm.saveAgentSays,
        // Only use the LLM's reason when the final decision is the one it suggested.
        finalReason: llm.suggested === decision ? llm.finalReason : template.finalReason,
        ...futureYou,
      };
    },
  };
}

export const engine: AgentEngine = createEngine();
