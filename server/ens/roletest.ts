// pnpm ens:roletest -> signs as the FRIEND. One write must succeed, every other write must revert.
// Needs SEPOLIA_FRIEND_PRIVATE_KEY, SEPOLIA_RPC_URL, SEPOLIA_RESOLVER_ADDRESS in .env (so it does not run in CI).
import { BaseError, parseAbi, type Abi } from "viem";
import { approvalRecordKey } from "../../shared/types.ts";
import { ADDR, registryAbi } from "./abi.ts";
import { account, publicClient, resolverAddress, send } from "./client.ts";
import { HEDERA_TESTNET_COIN_TYPE, PARENT, friendAddress, labelId, nodeOf } from "./names.ts";
import { readText } from "./read.ts";

const resolverAbi = parseAbi([
  "error NotAuthorised()",
  "function setText(bytes32 node, string key, string value)",
  "function setAddr(bytes32 node, uint256 coinType, bytes a)",
  "function setFriend(bytes32 node, address friend)",
  "function setAdmin(address a)",
]);
const me = account("FRIEND");
if (me.address.toLowerCase() !== friendAddress().toLowerCase()) throw new Error("SEPOLIA_FRIEND_ADDRESS does not match the friend key");

const user = `dhruva.${PARENT}`;
const node = nodeOf(user);
let failures = 0;
const row = (ok: boolean, what: string, detail: string) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}\n      ${detail}`);
};

// 1. The one thing the friend may do.
const key = approvalRecordKey("test-1");
const tx = await send("FRIEND", { address: resolverAddress(), abi: resolverAbi, functionName: "setText", args: [node, key, "REFUSED"] });
const back = await readText(user, key, 0);
row(back === "REFUSED", `friend sets ${key} = REFUSED (must succeed)`, `${tx.url}  (read back: ${back})`);

// 2. Everything else must revert. We simulate against the chain: a revert here is the same revert a real tx would hit.
const server = account("SERVER");
// Control: the same call signed by the server account must NOT revert, so a revert for the friend is about permissions, not a bad call.
async function control(address: `0x${string}`, abi: Abi, functionName: string, args: unknown[]): Promise<string> {
  try {
    await publicClient().simulateContract({ address, abi, functionName, args, account: server } as never);
    return "control: the same call from the server account is accepted";
  } catch {
    return "control FAILED: the server account is rejected too, this check proves nothing";
  }
}
async function mustRevert(what: string, address: `0x${string}`, abi: Abi, functionName: string, args: unknown[], controlArgs = args) {
  try {
    await publicClient().simulateContract({ address, abi, functionName, args, account: me } as never);
    row(false, `${what} (must revert)`, "it did NOT revert");
  } catch (e) {
    const err = e instanceof BaseError ? e.walk() : e;
    const name = (err as { data?: { errorName?: string } }).data?.errorName;
    const reason = name ?? (err as { shortMessage?: string }).shortMessage ?? (err as Error).message;
    const c = await control(address, abi, functionName, controlArgs);
    row(c.startsWith("control:"), `${what} (must revert)`, `reverted: ${String(reason).split("\n")[0]}; ${c}`);
  }
}
const R = resolverAddress();
await mustRevert("friend changes rulesHash", R, resolverAbi, "setText", [node, "rulesHash", "0x00"]);
await mustRevert("friend changes perPurchaseLimit", R, resolverAbi, "setText", [node, "perPurchaseLimit", "999999"]);
await mustRevert("friend sets a key that only looks like the prefix", R, resolverAbi, "setText", [node, "secondthought.approvalX", "APPROVED"]);
await mustRevert("friend writes an approval key on another name (spend.dhruva)", R, resolverAbi, "setText", [nodeOf(`spend.${user}`), key, "APPROVED"]);
await mustRevert("friend changes an addr record (Hedera coin type)", R, resolverAbi, "setAddr", [node, HEDERA_TESTNET_COIN_TYPE, me.address]);
await mustRevert("friend changes an ETH addr record", R, resolverAbi, "setAddr", [node, 60n, me.address]);
await mustRevert("friend names himself friend of another name", R, resolverAbi, "setFriend", [nodeOf(`save.${user}`), me.address]);
await mustRevert("friend takes over the resolver contract (setAdmin)", R, resolverAbi, "setAdmin", [me.address]);
await mustRevert("friend changes the resolver of the name in the ENS registry", ADDR.ethRegistry, registryAbi, "setResolver", [labelId(PARENT.replace(/\.eth$/, "")), me.address]);
await mustRevert("friend transfers the name (owner change)", ADDR.ethRegistry, registryAbi, "safeTransferFrom", [me.address, me.address, labelId(PARENT.replace(/\.eth$/, "")), 1n, "0x"], [server.address, server.address, labelId(PARENT.replace(/\.eth$/, "")), 1n, "0x"]);

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed: the friend can write approval records and nothing else.");
process.exit(failures ? 1 : 0);
