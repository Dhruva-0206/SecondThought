# Deploy

Live: web https://secondthought-lemon.vercel.app, API https://api-production-fcf5f59c.up.railway.app (Railway project `secondthought`, service `api`; Vercel project `secondthought`).

Two hosts:
- **API server** (`server/`) on **Railway**, built from the root `Dockerfile` (`railway.json`). Any Docker host works the same way.
- **Web app** (`web/`) on **Vercel** (`web/vercel.json`).

Everything runs on testnets: Hedera testnet and Sepolia. Never put mainnet keys here.

## 1. API server on Railway

1. Railway → New Project → Deploy from GitHub repo → `Dhruva-0206/SecondThought`, branch `main`. Or from a local folder: `railway init`, `railway add --service api`, `railway volume add --mount-path /data`, `railway up`. In Git Bash, set `MSYS_NO_PATHCONV=1` first, or `/data` becomes a Windows path.
   Railway reads `railway.json`: Dockerfile build, health check `GET /health`.
2. Service → Settings → Volumes → Add volume, mount path **`/data`**.
   The Dockerfile sets `DATA_DIR=/data`. Decisions, HCS openings and the Telegram chat id live there. Without the volume, every deploy forgets them, and `/verify` can no longer open old commitments.
3. Service → Variables: add the variables from the table below.
4. Settings → Networking → Generate Domain. Note the URL, for example `https://secondthought-api.up.railway.app`.
5. Check: `curl https://<api-domain>/health` returns `{"ok":true}`.
6. Once the web URL exists (step 2), set `WEB_ORIGIN` to it and redeploy.

Railway sets `PORT`; the server listens on it (falling back to `SERVER_PORT`, then 8788).

### Server variables

| Variable | Needed | Value |
|---|---|---|
| `HEDERA_NETWORK` | yes | `testnet` |
| `HEDERA_OPERATOR_ID`, `HEDERA_OPERATOR_KEY` | yes | from local `.env` |
| `HEDERA_USER_ID`, `HEDERA_USER_KEY` | yes | from local `.env` |
| `HEDERA_SPEND_AGENT_ID`, `HEDERA_SPEND_AGENT_KEY` | yes | from local `.env` |
| `HEDERA_SAVE_AGENT_ID`, `HEDERA_SAVE_AGENT_KEY` | yes | from local `.env` |
| `HEDERA_SAVINGS_ID`, `HEDERA_SAVINGS_KEY` | yes | from local `.env` |
| `HEDERA_TOPIC_ID` | yes | from local `.env` |
| `HEDERA_COMMIT_SALT` | yes | the **same** salt as local. A new salt breaks `/verify` for old decisions |
| `HBAR_INR_RATE` | yes | `1000` on the live demo (demo rate; higher means less testnet HBAR per payment) |
| `ETH_INR_RATE` | yes | from local `.env` |
| `SEPOLIA_RPC_URL` | yes | a Sepolia RPC URL |
| `SEPOLIA_PRIVATE_KEY` | yes | server key (pays ENS gas, mints users) |
| `SEPOLIA_FRIEND_PRIVATE_KEY` | yes, for Telegram | the friend key (writes approvals) |
| `SEPOLIA_FRIEND_ADDRESS` | yes | the friend's address (new users name it as their friend) |
| `SEPOLIA_RESOLVER_ADDRESS` | yes | `0x13529d1c1f7d923d3cc154781f13cd6991a3aab7` |
| `ENS_PARENT_NAME` | optional | default `secondthought.eth` |
| `MAINNET_RPC_URL` | optional | Ethereum mainnet RPC for read-only Uniswap pool data (default publicnode) |
| `ANTHROPIC_API_KEY` | optional | without it, the agents use the template text |
| `LLM_MODEL` | optional | `claude-haiku-5-5` |
| `WEB_ORIGIN` | yes | the Vercel URL, comma-separated if several: `https://secondthought.vercel.app,http://localhost:3000`. No trailing slash needed |
| `DECIDE_PER_IP_PER_HOUR` | optional | default `20`, live demo `60` (judges share one venue IP). `0` = no limit |
| `DECIDE_PER_DAY` | optional | default `300`. The total across all visitors, live demo `1000`. `0` = no limit |
| `COOLOFF_SECONDS` | optional | `120` for the demo (default `86400`) |
| `TELEGRAM_BOT_TOKEN` | optional | the bot runs only with it |
| `TELEGRAM_FRIEND_CHAT_ID` | optional | set it, so a fresh volume needs no `/start` |
| `DEMO_FOMO` | optional | as in local `.env` |
| `DATA_DIR` | set by the Dockerfile | `/data` |

Telegram uses long polling: **only one server may run with the bot token**. Stop the local server, or start it with `TELEGRAM_BOT_TOKEN=` empty, while the hosted one runs. Otherwise Telegram returns 409 Conflict.

## 2. Web app on Vercel

1. Vercel → Add New → Project → import `Dhruva-0206/SecondThought`.
2. **Root Directory: `web`**. From a local folder: run `vercel project update <name> --root-directory web --source-files-outside-root-directory`, then `vercel deploy --prod` from the **repo root**. `.vercelignore` keeps `.env` and `server/data` out of the upload. Leave "Include files outside the root directory" on: the app imports `../shared` and `../server/config`.
   Framework Next.js; install and build commands come from `web/vercel.json`.
3. Environment variables (Production and Preview):

| Variable | Needed | Value |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | the Railway URL, for example `https://secondthought-api.up.railway.app` |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | optional | default publicnode Sepolia |
| `NEXT_PUBLIC_RESOLVER_ADDRESS` | optional | default `0x13529d1c1f7d923d3cc154781f13cd6991a3aab7` |
| `NEXT_PUBLIC_HCS_TOPIC_ID` | optional | default `0.0.11729800` |

`NEXT_PUBLIC_*` values are built into the page. Redeploy after you change one. Never put a key in a `NEXT_PUBLIC_*` variable.

4. Deploy, then put the Vercel URL into the Railway `WEB_ORIGIN` and redeploy the API.

## 3. Check after deploy

1. Open the Vercel URL → `node scripts/judge-tour.mjs <url> 3` passes, or by hand: Home → create or pick a user.
2. Shop → buy a coffee (ALLOW, HashScan link), and a late-night Zomato order (BLOCK_AND_SAVE).
3. History shows both. A HashScan link opens.
4. Run `curl -X POST https://<api-domain>/decide` 21 times from one IP: number 21 returns 429.

## Notes
- The rate limits are in memory: a restart resets them, and they count per instance. Run **one** instance.
- The per-IP limit trusts the first `X-Forwarded-For` address. The daily cap still bounds the total spend if someone fakes it.
- Before a USER payment, if USER is under 30 HBAR, the server tops it up from the operator. Keep the operator funded (testnet faucet).
- Cooling-off payments are Hedera scheduled transactions. They run even if the server is down.
