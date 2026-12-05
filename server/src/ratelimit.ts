// Rate limits for /decide: every call can move testnet HBAR and calls the LLM.
// shortcut: in memory, reset on restart and per server instance; use Redis if we ever run more than one instance.
import { HttpError } from "../ens/users.ts";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);

export function decideLimits(env = process.env) {
  return { perIpPerHour: num(env.DECIDE_PER_IP_PER_HOUR, 20), perDay: num(env.DECIDE_PER_DAY, 300) };
}

const byIp = new Map<string, number[]>();
let day: number[] = [];

// Throws 429 when the IP used its hourly allowance or the server hit its daily total. 0 means no limit.
export function checkDecideLimit(ip: string, now = Date.now(), limits = decideLimits()): void {
  day = day.filter((t) => now - t < DAY);
  const mine = (byIp.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (limits.perDay && day.length >= limits.perDay) throw new HttpError(429, "The demo reached today's limit. Please try again tomorrow.");
  if (limits.perIpPerHour && mine.length >= limits.perIpPerHour) throw new HttpError(429, "Too many requests from you. Try again in an hour.");
  mine.push(now);
  day.push(now);
  byIp.set(ip, mine);
}

export function resetDecideLimits(): void {
  byIp.clear();
  day = [];
}

// First address in X-Forwarded-For (set by the host's proxy), else the socket address.
export function clientIp(forwarded: string | string[] | undefined, remote: string | undefined): string {
  return String(forwarded ?? remote ?? "unknown").split(",")[0].trim();
}

// A separate hourly allowance for other paid calls (screenshot reading), so they do not eat the /decide allowance.
export function hourlyLimiter(perIp: number, total: number) {
  let hits: { ip: string; at: number }[] = [];
  return (ip: string, now = Date.now()): void => {
    hits = hits.filter((h) => now - h.at < HOUR);
    if (hits.length >= total || hits.filter((h) => h.ip === ip).length >= perIp) throw new HttpError(429, "Too many requests. Try again in an hour.");
    hits.push({ ip, at: now });
  };
}
