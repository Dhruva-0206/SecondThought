// pnpm ens:agentcard [userName] -> publishes discovery records on the agent names: what the agent does, where to call it,
// and which asset/chain it prefers. Additive text records only; rules/prompt hashes are untouched.
import { parseAbi } from "viem";
import { resolverAddress, send } from "./client.ts";
import { PARENT, nodeOf } from "./names.ts";

const abi = parseAbi(["function setText(bytes32 node, string key, string value)"]);
const user = `${process.argv[2] ?? "dhruva"}.${PARENT}`;
const only = process.argv[3]; // optional: write just this one record key
const api = process.env.PUBLIC_API_URL ?? "https://api-production-fcf5f59c.up.railway.app";
const about = {
  spend: "Spend agent: argues for a purchase or trade, then a rule layer decides. Every decision is hashed on Hedera HCS.",
  save: "Save agent: argues against waste and swaps blocked money into USDC savings on Hedera (SaucerSwap).",
};
for (const agent of ["spend", "save"] as const) {
  const name = `${agent}.${user}`;
  const records: [string, string][] = [
    ["description", about[agent]],
    ["url", "https://secondthought-lemon.vercel.app"],
    ["agent.endpoint", `${api}/decide`],
    ["agent.mcp", `${api}/mcp`],
    ["agent.verify", `${api}/verify/{requestId}`],
    ["agent.payment", "HBAR on hedera-testnet; savings in USDC on hedera-testnet"],
  ];
  for (const [k, v] of records) {
    if (only && k !== only) continue;
    const tx = await send("SERVER", { address: resolverAddress(), abi, functionName: "setText", args: [nodeOf(name), k, v] });
    console.log(`${name} ${k}: ${tx.url}`);
  }
}
