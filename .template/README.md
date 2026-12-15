# {{PROJECT_NAME}}

[![CI](https://github.com/{{OWNER}}/{{REPO}}/actions/workflows/ci.yml/badge.svg)](https://github.com/{{OWNER}}/{{REPO}}/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

{{DESCRIPTION}}

## The problem

<!-- Two sentences: what goes wrong without this, and for whom. -->

## Architecture

```mermaid
flowchart LR
    client[Client] -->|HTTP JSON| http[Fastify routes]
    ops[Operator] -->|pnpm cli| cli[CLI]
    http --> core[Core: services and rules]
    cli --> db
    core --> store{Store}
    store -->|no DATABASE_URL| mem[(In memory)]
    store -->|Kysely| db[(PostgreSQL)]
```

The core has no framework imports: HTTP and the CLI are thin entry points over it. More detail, including the main request flow, in [docs/architecture.md](docs/architecture.md).

## Quick start

Needs Docker. Running the app or the tests on your machine also needs Node 26 and pnpm 12.

```sh
git clone https://github.com/{{OWNER}}/{{REPO}}.git
cd {{REPO}}
cp .env.example .env   # starts the app with Postgres; edit COMPOSE_FILE to add Redis
make up                # builds the image, starts the stack, waits until healthy
make seed              # loads demo data through the API
pnpm install
make test              # type check, then tests against a real Postgres (Testcontainers)
```

The API is at http://localhost:3000. `pnpm cli help` lists the operator commands.

## The number

<!-- One hard number: a benchmark, a tested invariant, or a measured latency. -->

| Metric | Result | How it was measured |
| --- | --- | --- |
| | | Machine, load, and the exact command |

## Failure modes and limits

<!-- The two or three that matter most. The full list is in docs/failure-modes.md. -->

See [docs/failure-modes.md](docs/failure-modes.md).

## Decisions

Recorded in [docs/decisions/](docs/decisions/), one file per decision.

## Future work

<!-- Anything from the "won't build" list goes here, not into the code. -->

## Licence

[MIT](LICENSE)
