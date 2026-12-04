// pnpm ens:setup -> deploy resolver, register secondthought.eth, create dhruva + shan names. Safe to re-run.
// Hard cap: stops if the server account has spent more than MAX_SPEND_ETH since the first run.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setEnv } from "../hedera/envfile.ts";
import { randomBytes } from "node:crypto";
import { parseEther, zeroAddress, zeroHash, type Hex } from "viem";
import { ADDR, controllerAbi, registryAbi } from "./abi.ts";
import { account, deployResolver, env, ethBalance, etherscanAddress, publicClient, send, sendEth } from "./client.ts";
import { PARENT, createFriendName, createUserNames, friendAddress, isTaken, nodeOf } from "./names.ts";

const MAX_SPEND_ETH = 0.5;
const server = account("SERVER").address;
const baseFile = "server/data/ens-start-balance.json";

mkdirSync("server/data", { recursive: true });
if (!existsSync(baseFile)) writeFileSync(baseFile, JSON.stringify({ startBalance: await ethBalance(server) }));
const start = (JSON.parse(readFileSync(baseFile, "utf8")) as { startBalance: number }).startBalance;
const spent = async () => start - (await ethBalance(server));
const guard = async () => {
  const s = await spent();
  if (s > MAX_SPEND_ETH) throw new Error(`Spent ${s.toFixed(4)} SepoliaETH, over the ${MAX_SPEND_ETH} cap. Stopping.`);
};

console.log(`server ${server}, balance ${(await ethBalance(server)).toFixed(4)} SepoliaETH`);

console.log("\n== 1. Resolver contract ==");
if (!process.env.SEPOLIA_RESOLVER_ADDRESS) {
  const { address, tx } = await deployResolver();
  setEnv("SEPOLIA_RESOLVER_ADDRESS", address);
  console.log(`  deployed ${address}\n  ${tx.url}`);
} else console.log(`  already deployed: ${etherscanAddress(process.env.SEPOLIA_RESOLVER_ADDRESS)}`);
await guard();

console.log(`\n== 2. Register ${PARENT} (1 year) ==`);
const label = PARENT.replace(/\.eth$/, "");
const owner = await publicClient().readContract({ address: ADDR.registry, abi: registryAbi, functionName: "owner", args: [nodeOf(PARENT)] });
if (owner !== zeroAddress) {
  console.log(`  already registered (registry owner ${owner})`);
} else {
  const secret = `0x${randomBytes(32).toString("hex")}` as Hex;
  const registration = {
    label, owner: server, duration: 31536000n, secret, resolver: env("SEPOLIA_RESOLVER_ADDRESS") as `0x${string}`,
    data: [] as `0x${string}`[], reverseRecord: 0, referrer: zeroHash,
  };
  const commitment = await publicClient().readContract({ address: ADDR.controller, abi: controllerAbi, functionName: "makeCommitment", args: [registration] });
  const c = await send("SERVER", { address: ADDR.controller, abi: controllerAbi, functionName: "commit", args: [commitment] });
  console.log(`  commit: ${c.url}\n  waiting 70 s for the commitment age...`);
  await new Promise((r) => setTimeout(r, 70_000));
  const price = await publicClient().readContract({ address: ADDR.controller, abi: controllerAbi, functionName: "rentPrice", args: [label, 31536000n] });
  const value = ((price.base + price.premium) * 110n) / 100n; // +10%, the controller refunds the rest
  const r = await send("SERVER", { address: ADDR.controller, abi: controllerAbi, functionName: "register", args: [registration], value });
  console.log(`  register: ${r.url}`);
}
await guard();

console.log("\n== 3. Friend gas ==");
const friend = friendAddress();
if ((await ethBalance(friend)) < 0.04) {
  const t = await sendEth(friend, parseEther("0.05"));
  console.log(`  sent 0.05 SepoliaETH to the friend: ${t.url}`);
} else console.log("  friend already funded");

console.log("\n== 4. shan.secondthought.eth (friend's name) ==");
if (await isTaken(`shan.${PARENT}`)) console.log("  exists");
else for (const t of await createFriendName("shan")) console.log(`  ${t.url}`);
await guard();

console.log("\n== 5. dhruva.secondthought.eth + spend./save. subnames ==");
if (await isTaken(`dhruva.${PARENT}`)) console.log("  exists");
else {
  const u = await createUserNames("dhruva");
  console.log(`  ${u.ensName}\n  ${u.spendEnsName}\n  ${u.saveEnsName}\n  rulesHash ${u.rulesHash}\n  promptHash ${u.promptHash}`);
  for (const t of u.txs) console.log(`  ${t.url}`);
}
console.log(`\nSpent so far: ${(await spent()).toFixed(5)} SepoliaETH (cap ${MAX_SPEND_ETH}).`);
