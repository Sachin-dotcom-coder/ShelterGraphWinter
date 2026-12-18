.PHONY: setup check test lint dev bench app-install app-start app-android app-lint app-typecheck app-test app-e2e tokens icons contrast-check copy-check i18n-check

setup:
	./scripts/setup.sh

check:
	./scripts/check.sh

test:
	.venv/bin/pytest
	npm --prefix app run test

lint:
	.venv/bin/ruff check .
	.venv/bin/ruff format --check .
	.venv/bin/mypy
	npm --prefix app run lint
	npm --prefix app run format:check
	npm --prefix app run typecheck

dev:
	./scripts/dev.sh

bench:
	.venv/bin/python optimizer/benchmarks/run.py --seed 42 --n-scenarios 100

app-install:
	npm --prefix app ci

app-start:
	npm --prefix app run start

app-android:
	npm --prefix app run android

app-lint:
	npm --prefix app run lint

app-typecheck:
	npm --prefix app run typecheck

app-test:
	npm --prefix app run test

app-e2e:
	maestro test app/.maestro

tokens:
	node app/scripts/gen-tokens.ts

icons:
	node app/scripts/gen-icons.ts

contrast-check:
	node app/scripts/contrast-check.ts

copy-check:
	node app/scripts/copy-budget.ts

i18n-check:
	node app/scripts/i18n-check.ts
