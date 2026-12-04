// Small helper to set KEY=value lines in .env without printing values.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { ENV_PATH } from "./client.ts";

export function setEnv(name: string, value: string): void {
  const text = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8") : "";
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const i = lines.findIndex((l) => l.startsWith(`${name}=`));
  if (i >= 0) lines[i] = `${name}=${value}`;
  else {
    if (lines.length && lines[lines.length - 1] === "") lines.pop();
    lines.push(`${name}=${value}`, "");
  }
  writeFileSync(ENV_PATH, lines.join(eol));
  process.env[name] = value;
}
