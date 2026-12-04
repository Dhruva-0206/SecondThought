// pnpm ens:compile -> contracts/artifacts/SecondThoughtResolver.json (abi + bytecode). Uses solc-js, no toolchain needed.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const solc = createRequire(import.meta.url)("solc");

const file = "contracts/SecondThoughtResolver.sol";
const input = {
  language: "Solidity",
  sources: { [file]: { content: readFileSync(file, "utf8") } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
};
const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (out.errors ?? []).filter((e: { severity: string }) => e.severity === "error");
if (errors.length) { console.error(errors.map((e: { formattedMessage: string }) => e.formattedMessage).join("\n")); process.exit(1); }
const c = out.contracts[file].SecondThoughtResolver;
writeFileSync("contracts/artifacts/SecondThoughtResolver.json", JSON.stringify({ abi: c.abi, bytecode: `0x${c.evm.bytecode.object}` }, null, 1));
console.log(`compiled SecondThoughtResolver, ${c.evm.bytecode.object.length / 2} bytes`);
