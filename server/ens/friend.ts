// The friend's answer, as an ENS write signed by the friend's own key. Used by the demo and by `pnpm ens:friend`.
// CLI: pnpm ens:friend <userEnsName> <requestId> APPROVED|REFUSED
import { approvalRecordKey, type ApprovalRecordValue, type TxRef } from "../../shared/types.ts";
import { parseAbi } from "viem";
import { resolverAddress, send } from "./client.ts";
import { nodeOf } from "./names.ts";

const abi = parseAbi(["function setText(bytes32 node, string key, string value)"]);

export function friendAnswer(userEnsName: string, requestId: string, value: ApprovalRecordValue): Promise<TxRef> {
  return send("FRIEND", { address: resolverAddress(), abi, functionName: "setText", args: [nodeOf(userEnsName), approvalRecordKey(requestId), value] });
}

if (process.argv[1]?.endsWith("friend.ts")) {
  const [name, id, value] = process.argv.slice(2);
  if (!name || !id || (value !== "APPROVED" && value !== "REFUSED")) {
    console.error("usage: pnpm ens:friend <userEnsName> <requestId> APPROVED|REFUSED");
    process.exit(1);
  }
  console.log((await friendAnswer(name, id, value)).url);
}
