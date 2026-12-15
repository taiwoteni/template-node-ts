# template-node-ts

[![CI](https://github.com/taiwoteni/template-node-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/taiwoteni/template-node-ts/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A Node and TypeScript service template, built on [repo-starter](https://github.com/taiwoteni/repo-starter). It starts with a small working API and CLI over a framework-free core. It also has validated config, SQL migrations, tests against a real Postgres and a production Docker image. CI checks all of it.

## Use it

```sh
gh repo create my-service --template taiwoteni/template-node-ts --public --clone
cd my-service
./scripts/init.sh     # name, description, owner and npm package name; deletes itself
pre-commit install
pnpm install          # needs Node 26 and pnpm 12
make test             # the Postgres tests need Docker
make up               # the app in Compose, at http://localhost:3000
```

## What's inside

Everything in repo-starter, plus:

| Piece | Details |
| --- | --- |
| Language | TypeScript, strict, on Node 26. In development Node runs the `.ts` files directly; `pnpm build` compiles them for production |
| Shape | `src/core` holds the logic and imports no framework. `src/http` (Fastify) and `src/cli` are thin entry points over it |
| Sample API | `GET/POST /api/items`, `GET /api/items/:id`, errors as RFC 9457 problem details, `/health/live` and `/health/ready` |
| CLI | `pnpm cli migrate`, `pnpm cli config` (passwords redacted), `pnpm cli help` |
| Config | Environment variables checked by Zod at start-up; a bad value stops the app with every problem listed |
| Database | Optional. Without `DATABASE_URL` the app uses an in-memory store. With it, Kysely on PostgreSQL 18 and plain SQL files in `migrations/`, applied on start under an advisory lock |
| Tests | Vitest for config, core, HTTP (through `inject`, no open port) and CLI; Postgres tests through Testcontainers |
| Quality | ESLint with typescript-eslint's strict type-checked rules, Prettier, v8 coverage summary in CI |
| Container | Multi-stage Dockerfile; the final image has production dependencies only and runs as `node`, not root |
| Compose | The app alone by default. `compose/postgres.yml` and `compose/redis.yml` each add a service and wire the app to it; `COMPOSE_FILE` in `.env` picks which |

Redis is wired as a service and a validated `REDIS_URL`, without a client. Add one (node-redis or ioredis) when a project needs a cache or a queue.

## Commands

| Command | What it does |
| --- | --- |
| `make up` / `make down` | Build and start the stack `COMPOSE_FILE` names, waiting for health checks / stop it |
| `make dev` | Run the app on your machine with reload, reading `.env` |
| `make test` | Type check, then all tests with a coverage report |
| `make lint` / `make format` | ESLint and Prettier check (plus the Definition of Done check) / apply fixes |
| `make smoke` | App, Postgres and Redis in Compose: call the API, run the CLI, restart, tear down |
| `make seed` / `make bench` | Load demo data through the API / placeholder for the benchmark |

## CI

Three jobs on every push:

- A gitleaks scan of the full history.
- Build and test: install from the lockfile, the Definition of Done check, type check, lint, tests, then the build. The coverage figure goes in the run summary and the report is uploaded as an artifact.
- A Compose smoke test of the built image with both optional services.

## Pinned versions

Checked against each project's latest release on 15 Dec 2026.

| Tool | Version |
| --- | --- |
| Node | 26.15.0 (LTS) |
| pnpm | 12.29.0 |
| TypeScript | 6.0.3 (7.0 is out, but typescript-eslint supports up to 6.0) |
| Fastify | 5.12.9 |
| Kysely / pg | 0.29.9 / 8.23.1 |
| Zod | 4.6.7 |
| Vitest | 5.1.2 |
| ESLint / typescript-eslint | 10.17.0 / 8.75.0 |
| Prettier | 3.10.2 |
| Testcontainers | 12.2.2 |
| PostgreSQL / Redis | 18.7 / 8.12.2 |

pnpm 12 refuses packages published less than a day ago. typescript-eslint, Prettier and Testcontainers each had a release that morning, so they are pinned one release back.

Dependabot proposes npm, Actions and image updates weekly, two days after release. It leaves major upgrades of Node, TypeScript and Postgres to be done by hand.

## Licence

[MIT](LICENSE)
