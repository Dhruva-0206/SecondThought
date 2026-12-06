import { TxChip } from "./TxChip";
import { DEMO_USER, RESOLVER, ensRecordsUrl, hcsTopicUrl } from "@/lib/config";

const code = (path: string) => `https://github.com/Dhruva-0206/SecondThought/blob/main/${path}`;

// One card per partner prize: what we used, where to see it live, where the code is. Keep in step with the README.
const prizes = [
  {
    name: "Hedera",
    track: "Smartest DeFi Agent",
    used: "Agent decisions move real testnet money: HBAR payments, a SaucerSwap V2 swap into USDC savings, scheduled transactions for cooling-off, and a hashed commitment per decision on HCS.",
    proofs: [
      ["SaucerSwap savings swap · HashScan", "https://hashscan.io/testnet/transaction/0.0.11729770-1796497126-784554094"],
      ["Cooling-off schedule, executed · HashScan", "https://hashscan.io/testnet/schedule/0.0.11750250"],
      ["HCS audit topic", hcsTopicUrl],
    ],
    paths: ["server/hedera/saucerswap.ts", "server/hedera/schedule.ts", "server/hedera/hcs.ts"],
  },
  {
    name: "ENS",
    track: "Best Integration of AI Agents with ENSv2",
    used: "Every user and both agents are ENS names. Rules, rules hash, prompt hash and score are text records. Our resolver lets the friend write approval records and nothing else.",
    proofs: [
      [`${DEMO_USER} · live ENS records`, ensRecordsUrl(DEMO_USER)],
      ["Friend's approval record · Etherscan", "https://sepolia.etherscan.io/tx/0xb30f9e2b243c894061f81b706117baa041b88fe981934ff7cc0c77fcf877cb73"],
      ["Our resolver · Etherscan", `https://sepolia.etherscan.io/address/${RESOLVER}`],
    ],
    paths: ["contracts/SecondThoughtResolver.sol", "server/ens/read.ts", "server/ens/roletest.ts"],
  },
  {
    name: "Uniswap",
    track: "Build with Uniswap",
    used: "Mainnet v3 pools give the 2-hour TWAP change and volatility that block a trade. An allowed trade runs a real QuoterV2 + SwapRouter02 swap on Sepolia with 2% slippage protection.",
    proofs: [
      ["Swap on Sepolia · Etherscan", "https://sepolia.etherscan.io/tx/0xf1f4aaa3fae5fd1327b705ce8be14b5e28941177fecc87d4206f487bc3635a74"],
      ["Developer feedback (FEEDBACK.md)", code("FEEDBACK.md")],
    ],
    paths: ["server/uniswap/market.ts", "server/uniswap/swap.ts"],
  },
] as const;

export function PrizeCards() {
  return (
    <section className="rule space-y-2 pt-8" aria-label="Prizes">
      <h2 className="text-xl font-semibold">For partner judges</h2>
      {prizes.map((p) => (
        <div key={p.name} className="rule space-y-3 py-6 text-sm">
          <div className="flex items-baseline justify-between gap-3"><b className="text-lg">{p.name}</b><span className="label text-right">{p.track}</span></div>
          <p className="leading-relaxed text-slate-300">{p.used}</p>
          <ul className="flex flex-wrap gap-2">
            {p.proofs.map(([label, url]) => <li key={url}><TxChip href={url} label={label} /></li>)}
          </ul>
          <ul className="num space-y-1 text-xs">
            {p.paths.map((f) => <li key={f}><a className="break-all text-muted underline hover:text-white" href={code(f)} target="_blank" rel="noreferrer">{f}</a></li>)}
          </ul>
        </div>
      ))}
    </section>
  );
}
