import { parseAbi } from "viem";

// ENSv2 on Sepolia (docs.ens.domains/learn/deployments, "Sepolia (ENSv2)"). The legacy v1 controller is no longer
// authorised on the base registrar, so .eth names can only be registered here (see docs/DECISIONS.md).
export const ADDR = {
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  ethRegistry: "0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4",
  mockUsdc: "0x240b0316df57887dbbe58b586508b19e633a14aa", // free to mint, 6 decimals; the registrar takes it as payment
  universalResolver: "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe",
} as const;

export const registrarAbi = parseAbi([
  "function isAvailable(string label) view returns (bool)",
  "function getRegisterPrice(string label, uint64 duration, address paymentToken) view returns (uint256 base, uint256 premium)",
  "function makeCommitment(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, bytes32 referrer) view returns (bytes32)",
  "function commit(bytes32 commitment)",
  "function register(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, address paymentToken, bytes32 referrer) returns (uint256 tokenId)",
]);

export const usdcAbi = parseAbi([
  "function mint(address to, uint256 amount)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
]);

// Name-level controls (owner, resolver) live on the registry, not on our resolver.
export const registryAbi = parseAbi([
  "function ownerOf(uint256 id) view returns (address)",
  "function setResolver(uint256 anyId, address resolver)",
  "function safeTransferFrom(address from, address to, uint256 id, uint256 amount, bytes data)",
]);
