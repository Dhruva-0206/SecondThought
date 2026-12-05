export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8788";
export const SEPOLIA_RPC = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL ?? "https://ethereum-sepolia-rpc.publicnode.com";
export const RESOLVER = (process.env.NEXT_PUBLIC_RESOLVER_ADDRESS ?? "0x13529d1c1f7d923d3cc154781f13cd6991a3aab7") as `0x${string}`;
export const HCS_TOPIC_ID = process.env.NEXT_PUBLIC_HCS_TOPIC_ID ?? "0.0.11729800";
export const DEMO_USER = "dhruva.secondthought.eth";
export const TAGLINE = "Every agent protects you from your agent. SecondThought protects you from yourself.";
export const PARENT_NAME = "secondthought.eth";
export const ensRecordsUrl = (name: string) => `/ens?name=${encodeURIComponent(name)}`;
export const hcsTopicUrl = `https://hashscan.io/testnet/topic/${HCS_TOPIC_ID}`;
