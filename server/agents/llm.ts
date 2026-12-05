// LLM layer. Supports ANTHROPIC_API_KEY or OPENAI_API_KEY (whichever is set; model in LLM_MODEL).
// The LLM writes the debate and may only make a decision STRICTER (ALLOW -> BLOCK_AND_SAVE). Never prints keys.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { Decision } from "../../shared/types.ts";
import type { Facts } from "./templates.ts";

export const LLM_TIMEOUT_MS = 8000;

const prompt = (name: string) => readFileSync(new URL(`./prompts/${name}.md`, import.meta.url), "utf8");
export const SPEND_PROMPT = prompt("spend");
export const SAVE_PROMPT = prompt("save");
export const FUTURE_PROMPT = prompt("future");
// promptHash = sha256(spend.md + save.md + future.md). Goes into the HCS commitment and the ENS record.
export const promptHash = (): string => createHash("sha256").update(SPEND_PROMPT + SAVE_PROMPT + FUTURE_PROMPT).digest("hex");

export interface LlmOutput {
  spendAgentSays: string;
  saveAgentSays: string;
  finalReason: string;
  futureYouSays?: string; // optional: the engine falls back to the template line
  suggested: "ALLOW" | "BLOCK_AND_SAVE";
}

// STRICTER ONLY. The only escalation allowed is ALLOW -> BLOCK_AND_SAVE.
// BLOCK_AND_SAVE and NEEDS_APPROVAL from the rules always stay, whatever the LLM says.
export function applyStricterOnly(baseline: Decision, suggested: unknown): Decision {
  if (baseline === "ALLOW" && suggested === "BLOCK_AND_SAVE") return "BLOCK_AND_SAVE";
  return baseline;
}

// Strict parse: anything unexpected returns undefined (the engine then uses templates).
export function parseLlmJson(text: string): LlmOutput | undefined {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end < start) return undefined;
    const o = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
    const ok = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= 600;
    if (!ok(o.spendAgentSays) || !ok(o.saveAgentSays) || !ok(o.finalReason)) return undefined;
    if (o.suggested !== "ALLOW" && o.suggested !== "BLOCK_AND_SAVE" && o.suggested !== "NEEDS_APPROVAL") return undefined;
    return {
      spendAgentSays: o.spendAgentSays.trim(),
      saveAgentSays: o.saveAgentSays.trim(),
      finalReason: o.finalReason.trim(),
      // Optional: a bad or missing line just means the engine uses the template.
      ...(typeof o.futureYouSays === "string" && o.futureYouSays.trim() && o.futureYouSays.length <= 160 ? { futureYouSays: o.futureYouSays.trim() } : {}),
      // NEEDS_APPROVAL is not a valid suggestion; treat it as "no escalation".
      suggested: o.suggested === "BLOCK_AND_SAVE" ? "BLOCK_AND_SAVE" : "ALLOW",
    };
  } catch {
    return undefined;
  }
}

export type Provider = "anthropic" | "openai";
export function provider(env = process.env): Provider | undefined {
  if (env.ANTHROPIC_API_KEY) return "anthropic";
  if (env.OPENAI_API_KEY) return "openai";
  return undefined;
}

const DEFAULT_MODEL: Record<Provider, string> = { anthropic: "claude-haiku-5-5", openai: "gpt-4o-mini" };
const system = () => `${SPEND_PROMPT}\n\n${SAVE_PROMPT}\n\n${FUTURE_PROMPT}`;

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`); // status only: never echo bodies or headers
  return res.json();
}

// Returns undefined when there is no key, the call fails, or it takes over 8 s.
export async function askLlm(facts: Facts): Promise<LlmOutput | undefined> {
  const p = provider();
  if (!p) return undefined;
  const model = process.env.LLM_MODEL || DEFAULT_MODEL[p];
  const user = `facts:\n${JSON.stringify(facts)}`;
  try {
    let text: string;
    if (p === "anthropic") {
      const r = (await post(
        "https://api.anthropic.com/v1/messages",
        { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
        { model, max_tokens: 2000, system: system(), messages: [{ role: "user", content: user }] },
      )) as { content: { type: string; text?: string }[] };
      text = r.content.filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
    } else {
      const r = (await post(
        "https://api.openai.com/v1/chat/completions",
        { authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        {
          model,
          max_tokens: 2000,
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: system() }, { role: "user", content: user }],
        },
      )) as { choices: { message: { content: string } }[] };
      text = r.choices[0]?.message?.content ?? "";
    }
    const out = parseLlmJson(text);
    if (!out) console.error(`llm (${p}): reply was not valid JSON in the expected shape, using templates`);
    return out;
  } catch (e) {
    console.error(`llm (${p}) failed, using templates: ${(e as Error).message}`);
    return undefined;
  }
}
