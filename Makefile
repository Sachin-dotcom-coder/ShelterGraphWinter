.PHONY: setup check test lint dev bench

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
