# SecondThought API server (server/). The web app (web/) deploys to Vercel.
# Runs the TypeScript directly with tsx, like `pnpm server:dev`.
FROM node:22-slim
WORKDIR /app
RUN corepack enable
# Manifests first so the install layer is cached.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY web/package.json web/package.json
# Same flag as CI. Only the root package (server deps + tsx) is installed.
RUN pnpm install --frozen-lockfile=false --filter secondthought
COPY tsconfig.json ./
COPY shared shared
COPY server server
COPY contracts/artifacts contracts/artifacts
ENV NODE_ENV=production \
    DATA_DIR=/data
# Mount a persistent volume at /data (a Railway volume; Railway rejects the VOLUME instruction): decisions, HCS openings and the Telegram chat id live there.
EXPOSE 8788
CMD ["node_modules/.bin/tsx", "server/src/index.ts"]
