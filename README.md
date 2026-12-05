<div align="center">

<img src="web/app/icon.svg" width="88" height="88" alt="SecondThought app icon">

<h1>SecondThought</h1>

<p><strong>A spending and trading guard that puts avoided spending toward a savings goal.</strong></p>

<p><a href="https://secondthought-lemon.vercel.app">Live demo</a> · <a href="https://api-production-fcf5f59c.up.railway.app/health">API health</a> · <a href="https://hashscan.io/testnet/topic/0.0.11729800">Hedera audit topic</a></p>

</div>

You had dinner delivered twice this week. Is a third order worth it when you’re saving for a trip? Put the order into SecondThought and watch two AI agents make the case. Spend weighs the convenience. Save shows what the order would take out of your budget. The same debate applies to trades, where the agents can also consider whether a price jump is driving the decision.

Built from scratch at ETHGlobal Agentic Markets 2026 for the Hedera, ENS, and Uniswap Foundation prize tracks.

1. **If it passes your rules, it can go through.** The demo sends an HBAR payment for a purchase or executes a Uniswap swap for a trade.
2. **If it looks impulsive, the money goes toward savings.** The app attempts to swap the demo HBAR into USDC on Hedera.
3. **If it is over your spending limit, your friend decides.** The request waits for their approval in an ENS record.

> **Test networks only.** The shop is simulated, and the demo uses shared testnet wallets. The market readings in Trade come from Ethereum mainnet.

## Try it and check the transactions

1. Open the live app and choose **Try it now with the demo account**.
2. In **Shop**, try the late-night delivery order. It is blocked, and the app shows where the money went. Then buy the coffee: it goes through, unless the shared demo account already bought coffee three times this week (the repeat-purchase rule blocks it; a name you create on Setup starts clean). Open the transaction link to check it on HashScan.
3. In **Trade**, turn on **Demo mode** to see what happens when a token jumps 25%. Turn it off to use live Uniswap readings. A trade that passes can run on Sepolia.
4. Try the laptop. You’ll see the request wait for an answer. The assigned friend can approve or refuse from their Sepolia wallet or through the configured Telegram bot.
5. Open **History** and select **Verify** on a decision to check it against the Hedera Consensus Service (HCS) log.

These are transactions from the hosted demo. You can open them without making a new purchase or trade.

| What we did | Where to check |
|---|---|
| Allowed a purchase and paid in HBAR | [Hedera payment](https://hashscan.io/testnet/transaction/0.0.11729770-1796466945-298006878) |
| Blocked an impulse purchase and swapped the funds into USDC savings | [SaucerSwap transaction](https://hashscan.io/testnet/transaction/0.0.11729770-1796466950-619606679) · [HCS commitment for the decision](https://hashscan.io/testnet/transaction/0.0.11729779-1796466953-802387953) |
| Allowed a trade and received 0.588605 testnet LINK for 0.001 ETH | [Uniswap transaction on Sepolia](https://sepolia.etherscan.io/tx/0xaf14c420895c93121218289c9ea84655f1472dc991e9eb4a70c0b5337c42e4ed) |

### Screenshots

These repository captures show the interface. The explorer links above show what settled in the hosted demo.

| The agents block a purchase | A purchase waits for a friend |
|---|---|
| <img src="docs/screenshots/05-shop-block-and-save.png" width="460" alt="Shop shows a blocked purchase and a savings decision"> | <img src="docs/screenshots/06-shop-needs-approval.png" width="460" alt="Shop shows a purchase awaiting the friend's approval"> |

| A trade triggers the price-spike rule | History shows a verified decision |
|---|---|
| <img src="docs/screenshots/12b-trade-fomo-blocked.png" width="460" alt="Trade shows a request blocked by the price-spike rule"> | <img src="docs/screenshots/10-history-verified.png" width="460" alt="History displays the verification result for a decision"> |

## Chrome extension: SecondThought at checkout

Press **Place order** or **Buy now** on a shop and the decision card appears over the page: allowed, blocked and saved, or ask your friend. Testnet money only; your order goes on only if you press continue.

<img src="docs/screenshots/wow-extension-blocked.png" width="260" alt="The decision card over a checkout page: blocked, saved instead">

**Install (2 minutes):**
1. Download this repo (Code → Download ZIP) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and pick the `extension/` folder.
3. Open the [demo checkout](https://secondthought-lemon.vercel.app/checkout-demo.html) and press **Place order**.
4. Optional: click the extension icon to use your own SecondThought name.

**Real shops:** on 5 Dec 2026 the card intercepted **Buy Now** on a public Amazon.in product page and **Buy at ₹…** on a public Flipkart product page, and read the item and price (checked without logging in, with our API stubbed). Checkout pages behind a login (Amazon, Flipkart, Zomato) were not tested; if the price cannot be read, the card asks you to type it. Code: [content script](extension/content.js), [price reading](extension/parse.js).

## More ways to get a second thought

| Feature | How to try it | Code |
|---|---|---|
| **Voice: a second thought in your ear.** The verdict and the Future You line are spoken (Web Speech API, so it plays in your earphones). | Shop → **🎤 Should I buy this?** → say "Should I buy sneakers for 4500 rupees?" → **Ask my agents**. 🔊 in the header mutes. Voice input needs Chrome or Safari. | [Voice.tsx](web/components/Voice.tsx), [question parser](shared/ask.ts) |
| **Cart screenshot.** Claude's vision reads the item and the rupee total; you check them, then the normal decision runs. | Shop → **📸 Upload a cart screenshot** | [cart.ts](server/agents/cart.ts), [prompt](server/agents/prompts/cart.md), [CartUpload.tsx](web/components/CartUpload.tsx) |
| **Telegram chat agent.** Ask before you buy and get the decision, Future You and proof links. | Message [@SecondThought_bot](https://t.me/SecondThought_bot): `should I buy pizza for ₹600?` (6 questions an hour; uses the demo account) | [chat.ts](server/telegram/chat.ts), [bot.ts](server/telegram/bot.ts) |
| **SecondThought Wrapped.** Money not spent, purchases blocked, best save, value at 60, ENS name and proof links on one card. | Open [/wrapped](https://secondthought-lemon.vercel.app/wrapped) → **Download PNG** | [page](web/app/wrapped/page.tsx), [totals](shared/wrapped.ts) |
| **Discipline score on ENS.** A 0 to 100 score and a streak, written to your ENS text records `secondthought.score` and `secondthought.streak`. | Buy something, then open **Friend** about 30 s later | [score](shared/score.ts), [ENS writer](server/src/score.ts), [ScoreCard.tsx](web/components/ScoreCard.tsx) |

Each feature sits behind a server flag (`FEATURE_*`, off by default, listed on [`GET /features`](https://api-production-fcf5f59c.up.railway.app/features)). Savings yield through Hedera lending was checked and **not** built: [why](docs/WIN-PLAN.md#savings-yield-on-hedera-checked-on-5-dec-2026-skipped).

| Voice | Cart screenshot | Wrapped | Score on ENS |
|---|---|---|---|
| <img src="docs/screenshots/wow-voice-heard.png" width="200" alt="Shop after a spoken question"> | <img src="docs/screenshots/wow-cart-read.png" width="200" alt="Item and total read from a cart screenshot"> | <img src="docs/screenshots/wow-wrapped-card.png" width="200" alt="Wrapped share card"> | <img src="docs/screenshots/wow-score-friend.png" width="200" alt="Discipline score on the Friend page"> |

## Who we built it for

A shopper can know their budget and still make an exception at checkout. A trader can have a plan and still buy because the price has just risen. We built SecondThought for that specific decision. Smaller requests can go through, impulse requests can fund a goal, and a friend can help with the decisions above a set limit.

## Architecture

### System overview

```mermaid
flowchart LR
    Web["Next.js web app"]
    API["Node.js and TypeScript API"]
    Engine["Rules engine and LLM debate"]
    Store["Decision history and private openings"]
    ENS["Sepolia ENS names and approval records"]
    Market["Ethereum mainnet Uniswap v3 pools"]
    Swap["Sepolia Uniswap v3 swaps"]
    Hedera["Hedera testnet payments, SaucerSwap, schedules and HCS"]
    Friend["Accountability friend"]

    Web --> API
    API --> Engine
    API --> Store
    API -->|Read policy and approvals| ENS
    API -->|Read market signals| Market
    API -->|Execute allowed trade| Swap
    API -->|Settle and publish commitments| Hedera
    Ext["Chrome extension at checkout"]
    Ext --> API
    API -->|Write discipline score| ENS
    Friend -->|Wallet writes approval| ENS
    Friend -->|Respond via Telegram bot| API
    API -->|Bot writes approval| ENS
```

The web app and both API implementations use [shared TypeScript types](shared/types.ts). The real API loads user rules from ENS, builds context from decision history, and reads Uniswap market data for supported trade signals. The hosted web app runs on Vercel. Railway runs the API with a persistent data volume. See [deployment setup](docs/DEPLOY.md).

### Decision flow

The [rule layer](server/agents/rules.ts) evaluates the configured purchase limit, budget remaining, purchase category and timing, repeat activity, and available trade signals. An above-limit request goes to the friend. Other impulse indicators can trigger a block. One LLM call supplies both agents' arguments and can turn an allow decision into a block. The rules retain authority over blocks and required approvals. If the model is unavailable, the app uses explanations from templates. Future You shows how the amount might compound under a fixed growth assumption. [Agent engine](server/agents/index.ts)

```mermaid
flowchart TD
    Request["Purchase or trade request"] --> Decision{"Rule checks and LLM verdict"}
    Decision -->|ALLOW| Execute["Demo HBAR payment or Sepolia swap"]
    Decision -->|BLOCK_AND_SAVE| Save["SaucerSwap into USDC savings, with HBAR transfer fallback"]
    Decision -->|NEEDS_APPROVAL| Wait["Wait for friend's ENS record"]
    Wait -->|Approved| Execute
    Wait -->|Refused| Refused["Request ends without a payment or swap"]
    Decision --> Audit["Decision commitment on Hedera HCS"]
    Execute -->|Approved request settles| Followup["Approval settlement commitment"]
```

A blocked purchase can also start a cooling-off period. The API creates a Hedera scheduled payment that waits for expiry, and the user can cancel it before execution. The savings transfer and the later purchase payment use separate funds.

### Friend approval and settlement

```mermaid
sequenceDiagram
    actor User
    participant API as SecondThought API
    actor Friend
    participant ENS as Sepolia ENS resolver
    participant Network as Hedera or Sepolia

    User->>API: Submit request above the spending limit
    API-->>User: Show request awaiting approval
    alt Friend responds with Sepolia wallet
        Friend->>ENS: Write approval or refusal
    else Friend responds in Telegram
        Friend->>API: Tap Approve or Refuse
        API->>ENS: Write response with configured friend signer
    end
    API->>ENS: Read the response
    alt Approved
        API->>Network: Execute the payment or swap
        API-->>User: Show transaction in request history
    else Refused
        API-->>User: Show refusal
    end
```

The resolver restricts the friend to approval records for the assigned user. The API checks the ENS response before releasing a pending payment or swap, and records successful approval settlement on Hedera. [Approval handler](server/src/approval.ts) · [Resolver](contracts/SecondThoughtResolver.sol)

## Sponsor integrations

### Hedera · Smartest DeFi Agent

When the app blocks a request, it attempts to swap HBAR for USDC on SaucerSwap V2 and sends the USDC to the demo savings account. If the swap fails, the server sends HBAR directly to that account. History shows which transaction ran. Hedera testnet also handles allowed demo purchases and cooling-off payments. [Swap code](server/hedera/saucerswap.ts) · [Fallback transfer](server/src/decide.ts#L96-L109) · [Scheduled payments](server/hedera/schedule.ts)

The Save account submits a salted decision commitment to HCS. The public log carries a request identifier, timestamp, and commitment hash. Item and merchant stay out of the public message. The API recomputes the commitment from its stored record and compares it with the Hedera mirror node using [the verification endpoint](server/src/verify.ts). Verification depends on access to the server's stored opening and salt.

[HCS topic 0.0.11729800](https://hashscan.io/testnet/topic/0.0.11729800) · [Savings account 0.0.11729780](https://hashscan.io/testnet/account/0.0.11729780) · [SaucerSwap router 0.0.1414040](https://hashscan.io/testnet/contract/0.0.1414040)

### ENS · Best Integration of AI Agents with ENSv2

The Sepolia parent `secondthought.eth` uses the ENSv2 registrar. Each profile has Spend and Save subnames. The demo uses `dhruva.secondthought.eth`, `spend.dhruva.secondthought.eth`, and `save.dhruva.secondthought.eth`. Agent records identify the role, model, prompt hash, and associated Hedera account. The API [reads user policy records](server/ens/read.ts#L35-L56), recomputes the rules hash, and reads the friend's approval from ENS before execution.

Our [custom resolver](contracts/SecondThoughtResolver.sol#L34-L58) grants the assigned friend permission to write approval records for the assigned node. The [role test](server/ens/roletest.ts) exercises both permitted approval writes and rejected changes to other records. In the demo, open the agent profile and its details to inspect the records, then open **Friend** for the approval flow.

[Sepolia resolver on Etherscan](https://sepolia.etherscan.io/address/0x13529d1c1f7d923d3cc154781f13cd6991a3aab7)

### Uniswap Foundation · Build with Uniswap

We read Ethereum mainnet v3 pools to see whether the price has jumped or become unusually volatile. Those readings feed into the trade rules. When a trade passes, we use Uniswap v3 on Sepolia to execute it with testnet funds.

| Integration | Review points |
|---|---|
| Mainnet pool data | [Pool addresses and fee tiers](server/uniswap/market.ts#L21-L25), [price change and volatility calculation](server/uniswap/market.ts#L38-L51), [pool reads and cache](server/uniswap/market.ts#L58-L102) |
| Trade decision | [Market signals passed into the engine](server/src/decide.ts#L63-L76), [allowed trade execution](server/src/decide.ts#L81-L90) |
| Sepolia swap | [Factory, SwapRouter02, QuoterV2 and WETH9 addresses](server/uniswap/swap.ts#L8-L13), [quote, minimum output, router call and receipt](server/uniswap/swap.ts#L46-L80) |

The server quotes with QuoterV2, applies a 2% slippage tolerance, and calls SwapRouter02's `exactInputSingle`. Each swap is capped at 0.005 ETH. [Uniswap developer feedback](FEEDBACK.md)

## Judge mode, proof and measured results
- **No wallet needed:** on the demo account, the Laptop purchase shows "Approve as friend" buttons (a real ENS write signed by the friend key; the server then pays once).
- **Proof panel:** every decision has "Proof · verify this decision" with its HCS commitment, ENS record and transaction links, and a button that recomputes the hash.
- **Allowed trade on demand:** on the demo account, Trade > Demo mode > "Calm market" forces a calm signal (+0.5%, 20% volatility) so an allowed trade runs a real Uniswap swap. Real mainnet volatility is about 150%, so without it trades are blocked. It only works for the demo account; other accounts always get the real market.
- **MCP:** `POST /mcp` (read-only tools: `get_agent_card`, `verify_decision`, `get_stats`), published as the `agent.mcp` ENS record.
- **ENS agent card:** `spend.` and `save.` names publish `description`, `url`, `agent.endpoint`, `agent.verify` and `agent.payment` records (`pnpm ens:agentcard`).

Measured live on 5 Dec 2026 in mobile emulation (390 px, `node scripts/mobile-flow.mjs`) and with curl:

| Action | Time |
|---|---|
| Coffee, ALLOW with a real HBAR payment | 5.0 s |
| Blocked purchase with SaucerSwap swap into savings | 5.4 s |
| Calm-market trade, ALLOW with a real Uniswap swap on Sepolia | 10.0 s (10 to 14 s over 3 runs) |
| Trade in "chasing the price" mode, blocked and saved | 6.7 s |
| Over-limit purchase, NEEDS_APPROVAL and HCS commitment | 5.9 s |
| Judge-mode approve, ENS write then payment | 6.9 s |
| Start cooling-off (ScheduleCreate) | 2.4 s |
| Cooling-off payment executes after the 120 s timer | 4 s later |
| Layout at 390 px | no horizontal overflow on any page |

Later the same night, with every feature flag on:

| Action | Time |
|---|---|
| Extension on the demo checkout: blocked / allowed / needs approval | 7.0 s / 4.9 s / 6.5 s |
| Spoken question to decision | 7.4 s |
| Cart screenshot read, then decision | 1.9 s, then 7.4 s |
| Calm-market trade with Uniswap swap | 17.6 s (one run) |
| Judge-mode approve, ENS write then payment | 15.9 s (one run) |
| Score visible in ENS on the Friend page after a purchase | about 20 s |

Allowed trade example: https://sepolia.etherscan.io/tx/0x3cdcc2d5ae5708370ee418b066432366c8a43e5df125ffd9fd2a968b9cb04425

## Known limits
- Testnets only. Demo rates `HBAR_INR_RATE=100`, `ETH_INR_RATE=600000`. Caps: 20 HBAR per payment, 0.005 ETH per swap.
- Real ETH volatility from the mainnet pool is far above our 0.5 limit, so only the judge-mode "Calm market" gives an allowed trade. Sepolia pool prices are not market prices; the market signal comes from Ethereum mainnet pools. ETH volatility sits near the 0.5 rule limit, so a trade can be blocked on a normal day.
- The server holds the demo keys (custodial). Judge mode only answers for the demo account.
- The Chrome extension is loaded unpacked; it is not in the Chrome Web Store. Voice was tested in Chrome with a simulated microphone, not on a phone with earphones. An inbound Telegram question typed by a person has not been tried.
- A trade made within seconds of another decision can wait for the score write on Sepolia to be mined first.
- Not done: Hedera lending yield, x402, ERC-8004 / HCS-14, ENS on Mainnet.

## Run locally

Use Node.js and pnpm 9.15.0. From the repo root:

```bash
pnpm install
pnpm mock
```

For the mock, set `NEXT_PUBLIC_API_URL=http://localhost:8787` in `web/.env.local`, then run `pnpm web:dev` in a second terminal. Open http://localhost:3000.

For the real testnet flow, configure the root `.env` using [the example](.env.example) and [deployment guide](docs/DEPLOY.md). Provision your testnet accounts, HCS topic, and ENS configuration before running `pnpm server:dev` on port 8788. Point `web/.env.local` at that port and run `pnpm web:dev`. Keep Telegram disabled locally if the hosted bot is already using the token.

```bash
pnpm typecheck
pnpm test
pnpm test:contract
```

## What the demo covers

- The storefront is simulated. Payments, swaps and savings use testnet funds, with fixed INR conversion rates and caps of 20 HBAR per Hedera payment and 0.005 ETH per Uniswap swap.
- The server controls shared demo wallets and operates the ENS namespace. The browser friend flow uses the assigned wallet, while the Telegram flow relies on the server holding the configured friend signer.
- Future You is an illustration. The savings balance and demo history represent testnet activity. The labeled price-spike mode overrides the trade signal for repeatable demos.

## Development and license

The repo includes the [project spec](docs/SPEC.md), [agent prompts](server/agents/prompts/), [planning prompts](docs/prompts/), and [AI-use disclosure](AI_USAGE.md). Licensed under [MIT](LICENSE).
