// pnpm ens:setup -> deploy resolver, register secondthought.eth (ENSv2), create shan + dhruva names. Safe to re-run.
// Hard cap: stops if the server account has spent more than MAX_SPEND_ETH since the first run.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { parseEther, zeroAddress, zeroHash, type Hex } from "viem";
import { setEnv } from "../hedera/envfile.ts";
import { ADDR, registrarAbi, usdcAbi } from "./abi.ts";
import { account, deployResolver, env, ethBalance, etherscanAddress, publicClient, send, sendEth } from "./client.ts";
import { PARENT, createFriendName, createUserNames, friendAddress, isTaken } from "./names.ts";

const MAX_SPEND_ETH = 0.5;
const server = account("SERVER").address;
const baseFile = "server/data/ens-start-balance.json";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

console.log(`\n== 2. Register ${PARENT} in ENSv2 (1 year, paid in free MockUSDC) ==`);
const label = PARENT.replace(/\.eth$/, "");
const DURATION = 31536000n;
const available = await publicClient().readContract({ address: ADDR.ethRegistrar, abi: registrarAbi, functionName: "isAvailable", args: [label] });
if (!available) {
  console.log("  already registered");
} else {
  const price = await publicClient().readContract({ address: ADDR.ethRegistrar, abi: registrarAbi, functionName: "getRegisterPrice", args: [label, DURATION, ADDR.mockUsdc] });
  const total = price[0] + price[1];
  const bal = await publicClient().readContract({ address: ADDR.mockUsdc, abi: usdcAbi, functionName: "balanceOf", args: [server] });
  if (bal < total * 2n) console.log(`  mint MockUSDC: ${(await send("SERVER", { address: ADDR.mockUsdc, abi: usdcAbi, functionName: "mint", args: [server, total * 10n] })).url}`);
  console.log(`  approve: ${(await send("SERVER", { address: ADDR.mockUsdc, abi: usdcAbi, functionName: "approve", args: [ADDR.ethRegistrar, total * 2n] })).url}`);
  const secret = `0x${randomBytes(32).toString("hex")}` as Hex;
  const resolver = env("SEPOLIA_RESOLVER_ADDRESS") as `0x${string}`;
  const commitment = await publicClient().readContract({
    address: ADDR.ethRegistrar, abi: registrarAbi, functionName: "makeCommitment", args: [label, server, secret, zeroAddress, resolver, DURATION, zeroHash],
  });
  console.log(`  commit: ${(await send("SERVER", { address: ADDR.ethRegistrar, abi: registrarAbi, functionName: "commit", args: [commitment] })).url}`);
  console.log("  waiting 65 s for the commitment age...");
  await sleep(65_000);
  let r;
  for (let attempt = 1; ; attempt++) {
    try {
      r = await send("SERVER", {
        address: ADDR.ethRegistrar, abi: registrarAbi, functionName: "register",
        args: [label, server, secret, zeroAddress, resolver, DURATION, ADDR.mockUsdc, zeroHash],
      });
      break;
    } catch (e) {
      if (attempt >= 5) throw e;
      console.log(`  register not ready (${(e as Error).message.split("\n")[0].slice(0, 80)}), retrying in 20 s...`);
      await sleep(20_000);
    }
  }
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
else console.log(`  ${(await createFriendName("shan")).url}`);
await guard();

console.log("\n== 5. dhruva.secondthought.eth + spend./save. subnames ==");
if (await isTaken(`dhruva.${PARENT}`)) console.log("  exists");
else {
  const u = await createUserNames("dhruva");
  console.log(`  ${u.ensName}\n  ${u.spendEnsName}\n  ${u.saveEnsName}\n  rulesHash ${u.rulesHash}\n  promptHash ${u.promptHash}`);
  for (const t of u.txs) console.log(`  ${t.url}`);
}
console.log(`\nSpent so far: ${(await spent()).toFixed(5)} SepoliaETH (cap ${MAX_SPEND_ETH}).`);
