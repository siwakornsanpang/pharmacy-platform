# Setup

## Local Docker Compose

Copy `.env.example` at the repository root to `.env`. Fill the five required values with distinct random hex strings of at least 32 characters. Keep the database passwords with the local volume. Leave the optional external URLs and storage key empty for a local run with an empty database.

Run `docker compose stop` from `D:\Thaipun` if that stack is running. Then run the following from this repository:

```sh
docker compose up --build -d
docker compose ps
```

| Local URL | Service |
| --- | --- |
| http://localhost:3000 | Pharmacy Web |
| http://localhost:3001 | Backoffice |
| http://localhost:3002/ready | Backend API readiness |

Compose creates the `pharmacy-network` bridge and applies Drizzle migrations to a dedicated local PostgreSQL 17.11 volume. The first page request compiles the frontend route. Storage, direct uploads, and Conference require their respective external settings to exercise those integrations. The database starts without application data or staff accounts.

To create a local Backoffice admin, run the following and enter a password at the prompt:

```sh
docker compose run --rm database-init npm run staff:create --workspace apps/backend-api -- --username localadmin --display-name "Local Admin"
```

Run `docker compose stop` here before starting Thaipun again. Stopping keeps the local PostgreSQL volume. Run `docker compose up -d` to resume Pharmacy.

## Node.js on the host

Node 24 (`engines` and `.nvmrc` 24.19.0). From the monorepo root:

```sh
npm ci --legacy-peer-deps
npm run build:shared
npm run typecheck
```

Named test database: local `postgresql://pharmacy_test@127.0.0.1:54329/pharmacy_test_*` only. `TEST_DATABASE_URL` must not equal `DATABASE_URL`.

Bootstrap a test admin with `npm run staff:create --workspace apps/backend-api` against the disposable DB. `npm run catalog:sync --workspace apps/backend-api` is idempotent; a second run must not change grants.

Apps:

- `npm run dev --workspace apps/backend-api`
- `npm run dev --workspace apps/pharmacy-web`
- `npm run dev --workspace apps/backoffice`

Operator env names: `docs/operations/env-inventory.md`. Conference remains an external URL (`CONFERENCE_API_URL`).
