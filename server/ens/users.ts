// POST /users: self-serve names for any visitor. Custodial: the server pays gas and owns everything.
import type { CreateUserResponse } from "../../shared/types.ts";
import { NAME_RE, PARENT, RESERVED, createUserNames, isTaken } from "./names.ts";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const PER_IP_PER_HOUR = 5;
const GLOBAL_PER_HOUR = 30; // caps what visitors can spend in gas
const HOUR = 3600_000;
const hits = new Map<string, number[]>();
let globalHits: number[] = [];
const inflight = new Set<string>();

function rateLimit(ip: string): void {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < HOUR);
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (mine.length >= PER_IP_PER_HOUR || globalHits.length >= GLOBAL_PER_HOUR) {
    throw new HttpError(429, "Too many new users, try again in an hour");
  }
  mine.push(now);
  globalHits.push(now);
  hits.set(ip, mine);
}

export async function createUser(rawName: unknown, ip: string): Promise<CreateUserResponse> {
  const name = typeof rawName === "string" ? rawName.trim().toLowerCase() : "";
  if (!NAME_RE.test(name)) throw new HttpError(400, "name must be 3-20 characters: a-z, 0-9 and hyphen");
  if (name.startsWith("-") || name.endsWith("-")) throw new HttpError(400, "name must not start or end with a hyphen");
  if (RESERVED.has(name)) throw new HttpError(409, `${name}.${PARENT} is reserved`);
  rateLimit(ip);
  if (inflight.has(name) || (await isTaken(`${name}.${PARENT}`))) throw new HttpError(409, `${name}.${PARENT} is already taken`);
  inflight.add(name);
  try {
    return await createUserNames(name);
  } finally {
    inflight.delete(name);
  }
}
