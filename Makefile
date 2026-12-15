# The same commands as every repo built from repo-starter.

-include .env
export

.PHONY: help up down dev test lint format smoke bench seed

help: ## List the commands
	@grep -E '^[a-z]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  make %-7s %s\n", $$1, $$2}'

up: ## Build the image and start the services COMPOSE_FILE names, waiting until healthy
	docker compose up -d --build --wait

down: ## Stop the stack (data is kept; `docker compose down -v` drops it)
	docker compose down

dev: ## Run the app on this machine with reload (Node 26; reads .env)
	pnpm dev

test: ## Type check, then unit, HTTP and Postgres tests (Testcontainers) with coverage
	pnpm typecheck
	pnpm test:coverage

lint: ## ESLint and Prettier, plus the Definition of Done check
	pnpm lint
	./scripts/check-dod.sh

format: ## Apply Prettier and ESLint fixes
	pnpm format

smoke: ## Start app, Postgres and Redis in Compose, call the API, tear down
	./scripts/smoke.sh

bench: ## Run the benchmark behind the README's number
	@echo "No benchmark yet. Add one and record the result in the README."

seed: ## Load demo data through the API of the running stack
	./scripts/seed.sh
