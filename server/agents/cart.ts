// Reads item and price from a cart screenshot with the LLM's vision. The user checks the result before any decision.
import { readFileSync } from "node:fs";
import type { CartReading } from "../../shared/types.ts";
import { provider } from "./llm.ts";
import { HttpError } from "../ens/users.ts";

const PROMPT = readFileSync(new URL("./prompts/cart.md", import.meta.url), "utf8");
export const MAX_IMAGE_CHARS = 5_000_000; // base64, the vision API limit

export function parseImage(v: unknown): { mediaType: string; data: string } {
  const m = typeof v === "string" ? /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(v) : null;
  if (!m) throw new HttpError(400, "Send a PNG, JPEG, WebP or GIF screenshot.");
  if (m[2].length > MAX_IMAGE_CHARS) throw new HttpError(413, "That picture is too large. Try a smaller screenshot.");
  return { mediaType: m[1], data: m[2] };
}

// The model's reply is untrusted: only short strings and a sane rupee amount get through.
export function parseCartReply(text: string): CartReading | undefined {
  try {
    const o = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, unknown>;
    const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
    const item = str(o.item, 80);
    if (!item) return undefined;
    const merchant = str(o.merchant, 40);
    const amount = o.currency === "INR" && typeof o.amount === "number" && o.amount > 0 && o.amount <= 10_000_000 ? Math.round(o.amount * 100) / 100 : undefined;
    return { item, ...(merchant ? { merchant } : {}), ...(amount ? { amount } : {}) };
  } catch {
    return undefined;
  }
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`vision HTTP ${res.status}`); // status only
  return res.json();
}

async function askVision(mediaType: string, data: string): Promise<string> {
  const p = provider();
  if (!p) throw new HttpError(503, "Reading screenshots is not available right now. Type the item and price instead.");
  if (p === "anthropic") {
    const r = await post("https://api.anthropic.com/v1/messages", { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" }, {
      model: process.env.LLM_MODEL || "claude-haiku-5-5",
      max_tokens: 2000,
      system: PROMPT,
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: mediaType, data } }, { type: "text", text: "Read this screenshot." }] }],
    });
    return r.content.filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  }
  const r = await post("https://api.openai.com/v1/chat/completions", { authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, {
    model: process.env.LLM_MODEL || "gpt-4o-mini",
    max_tokens: 2000,
    messages: [{ role: "system", content: PROMPT }, { role: "user", content: [{ type: "image_url", image_url: { url: `data:${mediaType};base64,${data}` } }] }],
  });
  return r.choices[0]?.message?.content ?? "";
}

export async function readCart(image: unknown, ask: typeof askVision = askVision): Promise<CartReading> {
  const { mediaType, data } = parseImage(image);
  let reply: string;
  try {
    reply = await ask(mediaType, data);
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error(`cart reading failed: ${(e as Error).message.split(/\r?\n/)[0]}`);
    throw new HttpError(502, "Could not read that screenshot. Try again, or type the item and price.");
  }
  const cart = parseCartReply(reply);
  if (!cart) throw new HttpError(422, "No purchase found in that picture. Try a cart or checkout screenshot.");
  return cart;
}
