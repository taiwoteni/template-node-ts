# Changelog

All notable changes to this template are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- `scripts/init.sh` now writes the project's description into `package.json`, which kept the template's own.

## [0.1.0] - 2026-12-15

### Added

- Strict TypeScript on Node 26, run directly in development through type stripping and compiled for production.
- A framework-free core with a sample items service, reached through thin Fastify and CLI entry points.
- Zod validation of environment config, with passwords redacted when printed.
- Kysely on PostgreSQL 18 with plain SQL migrations, safe to run from several instances at once.
- Vitest tests for config, core, HTTP and CLI, plus Postgres tests through Testcontainers.
- ESLint (strict, type-checked) and Prettier.
- Multi-stage Dockerfile that runs as a non-root user with production dependencies only.
- Optional Postgres and Redis in Compose, switched on through `COMPOSE_FILE`.
- CI with a secret scan, a coverage summary and a Compose smoke test.
- `init.sh` renames the npm package as well as filling in the placeholders.
- Everything from repo-starter v0.1.0.
