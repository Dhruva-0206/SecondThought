// pnpm ens:refresh [userName] -> rewrites rulesHash/promptHash/model on the user's spend. and save. names
// (run after the prompts or rules change, so the ENS records match what the server really uses).
import { parseAbi } from "viem";
import { configRulesHash } from "../src/config.ts";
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
console.log(`promptHash now ${promptHash()}`);
