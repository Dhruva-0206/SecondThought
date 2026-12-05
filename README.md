<div align="center">
<img src="docs/submission/logo.png" width="88" height="88" alt="SecondThought logo">
<h1>SecondThought</h1>
<p><strong>Every agent protects you from your agent. SecondThought protects you from yourself.</strong></p>
<p><a href="https://secondthought-lemon.vercel.app">Live demo</a> · <a href="https://secondthought-lemon.vercel.app/judge"><strong>60-second judge tour</strong></a> · <a href="#prizes">Prizes</a></p>
</div>

**The problem:** you know your budget, and at 1 AM you order anyway; budget apps only show you the chart afterwards.

<div align="center"><img src="docs/screenshots/blocked.gif" width="300" alt="A late-night ₹800 order is blocked, Future You says what it is worth at 60, and the money is swapped into savings"></div>

**Real on testnets** (the shop is simulated):
- **Hedera:** a blocked ₹800 is [swapped from HBAR to USDC savings on SaucerSwap](https://hashscan.io/testnet/transaction/0.0.11729770-1796497126-784554094), and every decision is [a hash on HCS](https://hashscan.io/testnet/topic/0.0.11729800).
- **ENS (Sepolia):** you and both agents are names; your friend approves a big buy by [writing one record](https://sepolia.etherscan.io/tx/0xb30f9e2b243c894061f81b706117baa041b88fe981934ff7cc0c77fcf877cb73), and can write nothing else.
- **Uniswap:** mainnet pools block a trade in a wild market; an allowed one is [a real swap on Sepolia](https://sepolia.etherscan.io/tx/0xf1f4aaa3fae5fd1327b705ce8be14b5e28941177fecc87d4206f487bc3635a74).

**Measured:** 6.4 s median from tapping Order to blocked, swapped into savings and logged on Hedera (our own 5 runs on the live site, 6 Dec 2026).

---

## Prizes

| | Hedera · Smartest DeFi Agent | ENS · AI Agents with ENSv2 | Uniswap Foundation · Build with Uniswap |
|---|---|---|---|
| **What we used** | HBAR payments, SaucerSwap V2 swap into savings, scheduled transactions (cooling-off), HCS commitments | `secondthought.eth` registered through ENSv2, our resolver, agent subnames, rules and score as text records, a friend role | v3 `observe()`/`slot0()` on mainnet, QuoterV2 + SwapRouter02 on Sepolia, 2% slippage |
| **Live proof** | [savings swap](https://hashscan.io/testnet/transaction/0.0.11729770-1796497126-784554094) · [cooling-off schedule, executed](https://hashscan.io/testnet/schedule/0.0.11750250) · [HCS topic](https://hashscan.io/testnet/topic/0.0.11729800) | [live records](https://secondthought-lemon.vercel.app/ens?name=dhruva.secondthought.eth) · [friend's approval tx](https://sepolia.etherscan.io/tx/0xb30f9e2b243c894061f81b706117baa041b88fe981934ff7cc0c77fcf877cb73) · [resolver](https://sepolia.etherscan.io/address/0x13529d1c1f7d923d3cc154781f13cd6991a3aab7) | [Sepolia swap](https://sepolia.etherscan.io/tx/0xf1f4aaa3fae5fd1327b705ce8be14b5e28941177fecc87d4206f487bc3635a74) · [FEEDBACK.md](FEEDBACK.md) |
| **Code** | [saucerswap.ts](server/hedera/saucerswap.ts) · [schedule.ts](server/hedera/schedule.ts) · [hcs.ts](server/hedera/hcs.ts) | [resolver](contracts/SecondThoughtResolver.sol) · [read.ts](server/ens/read.ts) · [roletest.ts](server/ens/roletest.ts) | [market.ts](server/uniswap/market.ts) · [swap.ts](server/uniswap/swap.ts) |

Built from scratch at ETHGlobal Agentic Markets 2026. Two AI agents with opposite goals argue before any money moves, a "Future You at 60" says what it is worth, a rule layer decides, and the LLM can only make it stricter.

## Try it

Open the [60-second judge tour](https://secondthought-lemon.vercel.app/judge): five taps on a shared demo account whose weekly and monthly counts start clean for every visitor. No sign-up, no wallet. Real chain confirmations make a full run take about 55 to 80 seconds.

1. A ₹250 coffee is **allowed** and paid in HBAR.
2. A ₹800 late-night order is **blocked** and swapped into savings.
3. A ₹20,000 laptop **asks a friend**; the demo friend writes the approval to ENS.
4. The blocked order can still be bought after a **cooling-off** you can cancel (2 minutes in the demo).
5. A trade is checked against the **real market** (blocked while volatility is high), then a labelled **calm market** (a real Uniswap swap).

You can also use Shop, Trade, Friend and History yourself, or create your own name on the Home page. A [Chrome extension](#chrome-extension-secondthought-at-checkout) brings the same verdict to a checkout page.

### Screenshots

| Blocked and saved | A friend approves | A trade, real then calm market |
|---|---|---|
| <img src="docs/submission/2-blocked-and-saved.png" width="300" alt="Blocked late-night order with Future You and the savings swap"> | <img src="docs/submission/3-friend-approves.png" width="300" alt="A laptop purchase approved by the demo friend"> | <img src="docs/submission/4-trade-checked.png" width="300" alt="A trade blocked on the real market and allowed in the calm market"> |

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
- **Fresh for every visitor:** the demo account's weekly category counts, trade count and monthly spend are not carried over, so one judge's coffees never block the next judge's. Other accounts keep full history.
- **No wallet needed:** on the demo account the friend can be answered with one tap (a real ENS write signed by the friend key; the server then pays once).
- **Proof panel:** every decision has "Proof · verify this decision" with its HCS commitment, ENS record and transaction links, and a button that recomputes the hash.
- **Allowed trade on demand:** on the demo account, Trade > Demo mode > "Calm market" forces a calm signal (+0.5%, 20% volatility) so an allowed trade runs a real Uniswap swap. Real mainnet volatility is about 150%, so without it trades are blocked. It only works for the demo account; other accounts always get the real market.
- **MCP:** `POST /mcp` (read-only tools: `get_agent_card`, `verify_decision`, `get_stats`), published as the `agent.mcp` ENS record.
- **ENS agent card:** `spend.` and `save.` names publish `description`, `url`, `agent.endpoint`, `agent.verify` and `agent.payment` records (`pnpm ens:agentcard`).

Measured on the live site on 6 Dec 2026 (390 px, fresh browser, `node scripts/judge-tour.mjs`, three runs in a row):

| Tour step | Time |
|---|---|
| Coffee allowed and paid | 8.7 to 9.9 s (includes loading the landing page) |
| Late-night order blocked and swapped into savings | 6.4 to 6.9 s |
| Friend asked, ENS approval written, paid | 18 to 35 s (waits for Sepolia blocks) |
| Cooling-off scheduled | 2.4 to 5.4 s |
| Real-market trade blocked, then calm-market swap | 17 to 22 s |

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

## Known limits
- Testnets only. Demo rates `HBAR_INR_RATE=1000` on the live site (100 until 5 Dec; lowered so testnet funds last through judging), `ETH_INR_RATE=600000`. Caps: 20 HBAR per payment, 0.005 ETH per swap.
- The 5 Dec tables and links above were taken at `HBAR_INR_RATE=100`.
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
