FROM node:24-bookworm

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json .npmrc ./
COPY --chown=node:node packages/contracts/package.json packages/contracts/
COPY --chown=node:node packages/http/package.json packages/http/
COPY --chown=node:node apps/backend-api/package.json apps/backend-api/
COPY --chown=node:node apps/backoffice/package.json apps/backoffice/
COPY --chown=node:node apps/pharmacy-web/package.json apps/pharmacy-web/
RUN npm ci --include=dev --no-audit --no-fund

COPY --chown=node:node tsconfig.base.json ./
COPY --chown=node:node packages/ packages/
COPY --chown=node:node apps/ apps/
COPY --chown=node:node scripts/ scripts/
COPY --chown=node:node tests/fixtures/ tests/fixtures/
# Drizzle stores hashes of the SQL bytes, including line endings.
RUN sed -i 's/\r$//' apps/backend-api/drizzle/*.sql \
    && npm run build:shared \
    && npm run build --workspace apps/backend-api

CMD ["npm", "run", "start", "--workspace", "apps/backend-api"]
