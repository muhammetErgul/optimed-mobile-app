FROM node:22-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/mobile/package.json ./apps/mobile/
COPY apps/admin/package.json ./apps/admin/

RUN npm ci --workspace @optimed/shared --workspace @optimed/api --include-workspace-root

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build --workspace @optimed/shared \
  && npm run build --workspace @optimed/api

EXPOSE 3000

CMD ["sh", "-c", "npm run prisma:migrate:deploy --workspace @optimed/api && npm run prisma:seed --workspace @optimed/api && node apps/api/dist/main.js"]
