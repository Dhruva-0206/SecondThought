# Uniswap developer feedback

We built SecondThought at ETHGlobal Agentic Markets 2026 to catch impulse trades before they go through. We used Uniswap v3 to read market prices on Ethereum mainnet and execute allowed trades on Sepolia.

## What we built

The server reads `slot0()` and `observe()` from mainnet pools. It uses eight 15-minute windows to calculate a two-hour price change and annualised volatility. A rise above 20% triggers the price-spike rule, and the agents can cite the same readings in their explanations.

When a trade passes, we simulate a QuoterV2 call in viem and submit `exactInputSingle` through SwapRouter02 with a minimum output 2% below the quote. In one hosted run, the quote and receipt both showed 0.588605 LINK for 0.001 ETH. [Sepolia receipt](https://sepolia.etherscan.io/tx/0xaf14c420895c93121218289c9ea84655f1472dc991e9eb4a70c0b5337c42e4ed) · [Contracts and source lines](README.md#uniswap-foundation--build-with-uniswap)

## What worked

- We found deployed code at the published Sepolia addresses for Factory, SwapRouter02, QuoterV2, and WETH9.
- A single `observe()` call gave us the cumulative ticks for all eight windows. That was enough to calculate the market signal without an indexer or API key.
- SwapRouter02 wrapped the input ETH when we passed it as `msg.value` and set `tokenIn` to WETH9. This kept the demo to one swap transaction.

## Where we got stuck and what would have helped

1. **Using Sepolia prices for a market signal.** When we checked the WETH/USDC pool, it priced ETH at roughly 47,000 USDC, while mainnet was around 1,500 USDC. We moved the price reads to mainnet and kept execution on Sepolia. A note about testnet pricing in the deployment docs would have helped us make that decision earlier.
2. **Finding a pool with liquidity.** We checked `factory.getPool(WETH, token, fee)` across tokens and fee tiers, then read each pool's `liquidity()`. We used ETH as the input so we could run the demo without sourcing test USDC first. A list of Sepolia pools with active liquidity would save builders that scan.
3. **Choosing the swap ABI.** The original SwapRouter's `exactInputSingle` struct includes a deadline. SwapRouter02 uses a different struct shape. A side-by-side ETH-to-token example would make that distinction easier to spot. The same example could show a QuoterV2 call using viem's `simulateContract`, since the quote function is declared without `view`.
4. **Interpreting pool ticks.** Token ordering changes the direction of the price move. Our first test expected the wrong sign. A worked TWAP example covering token ordering, decimals, and annualisation would help. We also added a cache and a fallback for unavailable observations, since `observe()` can revert when a pool has insufficient history. Our three selected pools returned the observations we needed.

We tested v3 pool reads and SwapRouter02 and encountered no contract bugs in those flows.

[Uniswap Developer Feedback Form](https://developers.uniswap.org/hackathon-feedback)
