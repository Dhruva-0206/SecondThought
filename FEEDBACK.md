# Uniswap developer feedback

Required for the Uniswap "Build with Uniswap" prize. We also submit the Uniswap Developer Feedback Form (https://developers.uniswap.org/hackathon-feedback) with a link to this file.

## What we built with Uniswap
The FOMO trade guard for SecondThought, with two real Uniswap v3 integrations and no v4 hook:
1. **Pool data as a decision input.** The server reads Uniswap v3 pools on Ethereum mainnet (`slot0()` plus `observe()` TWAP over eight 15-minute segments) and turns them into a 2-hour price change and an annualised volatility. The rule layer blocks "chasing the price" trades (price up more than 20%), and the Spend/Save agents quote the real numbers.
2. **A real swap.** When the agents allow a trade, the server asks QuoterV2 for a quote, then calls `exactInputSingle` on SwapRouter02 on Sepolia with `amountOutMinimum` = quote minus 2%. We checked the result against the receipt: the quote and the amount received were identical (for example 23.506563 USDC quoted and received for 0.0005 ETH).

Exact files and lines are listed in the README.

## What worked well
- The deployments table is right. Factory, SwapRouter02, QuoterV2 and WETH9 on Sepolia all had code at the documented addresses.
- `observe()` is a free price history. Eight points of TWAP in one `eth_call`, no indexer, no API key. This made a real "price change in 2 hours" signal cheap.
- SwapRouter02 wraps ETH for you: send `msg.value` with `tokenIn = WETH9` and it works, no separate deposit and no approval.
- Simulating the QuoterV2 call from viem (`simulateContract`) gave an exact quote.

## What was hard or unclear
- **Sepolia prices are not real.** The Sepolia WETH/USDC pool prices ETH at about 47,000 USDC, mainnet was about 1,500 that day. Testnet pools do not move with the market, so we could not use them for a price signal and had to read mainnet pools for data and Sepolia only for execution.
- **Finding a pool with liquidity on Sepolia.** There is no list of which Sepolia pools are liquid. We scanned `factory.getPool(WETH, token, fee)` for each token and fee tier and read `liquidity()`. Sepolia USDC cannot be minted (it is Circle's faucet), so only the ETH-to-token direction is practical for a demo.
- **Two routers, two struct shapes.** SwapRouter02's `exactInputSingle` has no `deadline`, the original SwapRouter's does. It is easy to paste the wrong ABI, and the failure is a plain revert.
- **QuoterV2 is not a `view` function.** It has to be called with `eth_call`/`simulateContract`, and many examples miss this.
- **Tick maths direction.** Whether the asset is token0 or token1 flips the sign of the price move. We wrote unit tests and still got a sign wrong in the first test (the code was right, the test was not).
- **`observe()` can revert if the pool's oracle cardinality is small.** We did not hit it on the three pools we used, but we had to design a cache and a "no signal" fallback.

## Docs or tools we wanted
- A Sepolia page that lists pools with liquidity and warns that prices are not market prices.
- A short TWAP example with `observe()` in viem or ethers (token ordering, decimals, annualising).
- A clear note on which router to use today (SwapRouter02 vs Universal Router) for a simple exact-input swap.

## Bugs we found
None in the contracts. We did not try v4 or the Universal Router.
