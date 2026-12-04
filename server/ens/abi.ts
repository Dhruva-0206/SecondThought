import { parseAbi } from "viem";

// Legacy ENS on Sepolia (see docs/DECISIONS.md for why).
export const ADDR = {
  registry: "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e",
  nameWrapper: "0x0635513f179D50A207757E05759CbD106d7dFcE8",
  controller: "0xfb3cE5D01e0f33f41DbB39035dB9745962F1f968",
} as const;

export const registryAbi = parseAbi([
  "function owner(bytes32 node) view returns (address)",
  "function resolver(bytes32 node) view returns (address)",
]);

export const nameWrapperAbi = parseAbi([
  "error Unauthorised(bytes32 node, address addr)",
  "function ownerOf(uint256 id) view returns (address)",
  "function getData(uint256 id) view returns (address owner, uint32 fuses, uint64 expiry)",
  "function setSubnodeRecord(bytes32 parentNode, string label, address owner, address resolver, uint64 ttl, uint32 fuses, uint64 expiry) returns (bytes32 node)",
  "function setResolver(bytes32 node, address resolver)",
  "function safeTransferFrom(address from, address to, uint256 id, uint256 amount, bytes data)",
]);

export const controllerAbi = parseAbi([
  "function available(string label) view returns (bool)",
  "function rentPrice(string label, uint256 duration) view returns ((uint256 base, uint256 premium))",
  "function makeCommitment((string label, address owner, uint256 duration, bytes32 secret, address resolver, bytes[] data, uint8 reverseRecord, bytes32 referrer) registration) view returns (bytes32)",
  "function commit(bytes32 commitment)",
  "function register((string label, address owner, uint256 duration, bytes32 secret, address resolver, bytes[] data, uint8 reverseRecord, bytes32 referrer) registration) payable",
]);
