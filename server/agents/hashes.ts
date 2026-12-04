// pnpm agents:hashes -> prints rulesHash and promptHash (the ENS text records need both).
import { configRulesHash } from "../src/config.ts";
import { promptHash } from "./llm.ts";

console.log(`rulesHash:  ${configRulesHash()}`);
console.log(`promptHash: ${promptHash()}`);
