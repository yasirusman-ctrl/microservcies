.PHONY: proto install run test lint clean docker-up docker-build

SERVICE ?= user_service

proto:
	bash scripts/gen_protos.sh

install:
	pip install -r requirements.txt

run-service:
	python -m services.$(SERVICE).main

run-all:
	bash scripts/run_local.sh

run-gateway:
	uvicorn gateway.main:app --reload --host 0.0.0.0 --port 8000

test:
	python -m pytest tests/ -v --cov=services --cov=gateway --cov-report=term-missing

lint:
	python -m ruff check services/ gateway/ tests/ 2>/dev/null || echo "ruff not installed, skipping"
	python -m pyright services/ gateway/ 2>/dev/null || echo "pyright not installed, skipping"

clean:
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name '*.pyc' -delete

docker-build:
	docker compose build

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f
