// pnpm ens:refresh [userName] -> rewrites rulesHash/promptHash/model on the user's spend. and save. names,
// and the user's own rulesHash (run after the prompts or the rules config change, so the ENS records match what the server really uses).
// Owner-only admin script: it re-hashes the rules values already on ENS, so check them before running it.
import { parseAbi } from "viem";
import { configRulesHash, rulesHash } from "../src/config.ts";
import { loadUserRules } from "./read.ts";
import { promptHash } from "../agents/index.ts";
import { resolverAddress, send } from "./client.ts";
import { PARENT, nodeOf } from "./names.ts";

const abi = parseAbi(["function setText(bytes32 node, string key, string value)"]);
const user = `${process.argv[2] ?? "dhruva"}.${PARENT}`;
for (const agent of ["spend", "save"]) {
  const node = nodeOf(`${agent}.${user}`);
  for (const [k, v] of [["rulesHash", configRulesHash()], ["promptHash", promptHash()], ["model", process.env.LLM_MODEL ?? "template"]] as const) {
    const tx = await send("SERVER", { address: resolverAddress(), abi, functionName: "setText", args: [node, k, v] });
    console.log(`${agent}.${user} ${k}: ${tx.url}`);
  }
}
// The user record: same rules values, hashed with the current config.
const { rules } = await loadUserRules(user);
const userHash = rulesHash(rules);
if (rules.rulesHash !== userHash) {
  const tx = await send("SERVER", { address: resolverAddress(), abi, functionName: "setText", args: [nodeOf(user), "rulesHash", userHash] });
  console.log(`${user} rulesHash: ${tx.url}`);
} else console.log(`${user} rulesHash already current`);
console.log(`promptHash now ${promptHash()}`);
