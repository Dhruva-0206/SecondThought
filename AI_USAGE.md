# How we used AI

We are Dhruva Somen Chakrabarty, Shantanu Somwanshi and Tanishqa Chopade. We built SecondThought during ETHGlobal Agentic Markets 2026. We set the product direction and made the decisions about what the agents and the friend could do. Claude and Claude Code helped us plan, implement, test and document the project.

## Tools

| Tool | What we used it for |
|---|---|
| Claude | Shantanu used it to plan the build, define the shared API, and work on the decision engine, prompts and Uniswap integration. |
| Claude Code | Dhruva used it to build and test the API, Hedera transactions and Telegram approval flow, and to work through deployment issues. |

## What we decided and did ourselves

- We chose the product and the three sponsor tracks. We wanted to intervene at the point of purchase or trade and give avoided spending a destination.
- We agreed on the three outcomes and the limits on each actor. Hard rules take precedence over the model, and the friend can answer approval requests for the assigned user.
- We agreed on the shared API types before building the web app against a mock. We used GitHub issues and pull requests to coordinate changes.
- We chose what to run on the hosted demo and checked the purchase, savings and trade flows against testnet transactions. [Demo and transaction links](README.md#try-it)

## What AI tools helped with, by area

| Area | Examples from this repository |
|---|---|
| Planning and interfaces | The [project spec](docs/SPEC.md), [decision log](docs/DECISIONS.md), [shared API types](shared/types.ts), and [mock API](server/mock/). |
| Decision engine | The [spending and trading rules](server/agents/rules.ts), [LLM integration](server/agents/llm.ts), and [Spend, Save and Future You prompts](server/agents/prompts/). |
| Checkout extension and new inputs | The [Chrome extension](extension/), [voice](web/components/Voice.tsx), [cart screenshot reading](server/agents/cart.ts) and [Telegram chat](server/telegram/chat.ts). We wrote the [feature brief](docs/prompts/overnight-wow.md) on 5 Dec, ran Claude Code against it overnight, and reviewed and merged the result in pull requests. |
| API and Hedera | The [decision and approval handlers](server/src/), [Hedera payments, swaps, schedules and audit log](server/hedera/), [Telegram bot](server/telegram/), and [deployment setup](docs/DEPLOY.md). |
| Web and ENS | The [Home, judge tour, Shop, Trade, Friend and History pages](web/app/), [ENS record handling](server/ens/), and [ENS permission checks](server/ens/roletest.ts). |
| Judge tour, landing page and submission pack | The [judge tour](web/app/judge/), landing story, README, art and submission texts. We wrote the [freeze brief](docs/prompts/overnight-sell.md) on 6 Dec and ran Claude Code overnight for the judge tour, landing story, README, art and submission texts. We reviewed and merged the output in PRs #55 to #63. |
| Market data and trade execution | The [Uniswap mainnet pool reads](server/uniswap/market.ts) and [Sepolia swap code](server/uniswap/swap.ts). |
| Submission | The [README](README.md), its diagrams and transaction references, this disclosure, and the [Uniswap feedback](FEEDBACK.md). |

## How we checked the work

- The CI workflow checks TypeScript, runs the unit and API contract tests, and builds the web app. The API contract test checks the response shapes the frontend uses. [CI workflow](.github/workflows/ci.yml) · [Contract test](scripts/contract-test.ts)
- The ENS role test checks that the friend can write an approval and that attempted writes outside that role are rejected. [ENS role test](server/ens/roletest.ts)
- The hosted demo history provides examples of an HBAR payment, a blocked purchase followed by a SaucerSwap transaction and HCS commitment, and a Uniswap swap on Sepolia. [Transaction evidence](README.md#try-it)

## Our rules

We direct the tools through the repository instructions, issues and prompts. We review changes in pull requests and record AI assistance in commit trailers. The same rules keep keys and tokens in local or hosted environment variables and out of the public repository. [Repository instructions](AGENTS.md) · [Development prompts](docs/prompts/)
