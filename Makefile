.PHONY: setup check test lint dev bench

setup:
	./scripts/setup.sh

check:
	./scripts/check.sh

test:
	.venv/bin/pytest
	npm --prefix frontend run test

lint:
	.venv/bin/ruff check .
	.venv/bin/ruff format --check .
	.venv/bin/mypy
	npm --prefix frontend run lint
	npm --prefix frontend run format:check

dev:
	./scripts/dev.sh

bench:
	.venv/bin/python optimizer/benchmarks/run.py --seed 42 --n-scenarios 100
