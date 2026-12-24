# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/worker/package.json apps/worker/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @freetube/worker... --config.confirmModulesPurge=false
COPY packages/shared packages/shared
COPY apps/worker apps/worker
RUN pnpm --filter @freetube/worker build

FROM node:22-bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production WORK_DIR=/work
RUN mkdir /work && chown node:node /work
COPY --from=build /repo/apps/worker/dist ./
USER node
# Le worker date ce fichier à chaque tour de boucle : trop vieux, il est bloqué.
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "process.exit(Date.now()-Number(require('fs').readFileSync('/tmp/worker-alive','utf8'))<30000?0:1)"
CMD ["node", "--enable-source-maps", "index.mjs"]
