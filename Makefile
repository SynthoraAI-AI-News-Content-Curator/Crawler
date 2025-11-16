.PHONY: help install dev build start test lint format clean crawl docker-build docker-run

# Default target
help:
	@echo "SynthoraAI Crawler - Available Commands"
	@echo "========================================"
	@echo "install          - Install all dependencies"
	@echo "dev              - Start development server"
	@echo "build            - Build for production"
	@echo "start            - Start production server"
	@echo "test             - Run tests"
	@echo "lint             - Check code style"
	@echo "format           - Format code"
	@echo "clean            - Clean build artifacts"
	@echo "crawl            - Run crawler manually"
	@echo "crawl:latest     - Fetch latest articles"
	@echo "crawl:past       - Fetch historical articles"
	@echo "python:crawl     - Run Python crawler"
	@echo "docker:build     - Build Docker image"
	@echo "docker:run       - Run Docker container"
	@echo "cron:install     - Install cron job"
	@echo "logs:clean       - Clean old log files"

# Dependencies
install:
	npm install
	cd python_crawler && pip install -r requirements.txt
	playwright install chromium

# Development
dev:
	npm run dev

build:
	npm run build

start:
	npm run start

# Testing & Quality
test:
	npm run test

lint:
	npm run lint

format:
	npm run format

# Crawling
crawl:
	npm run crawl

crawl\:latest:
	npm run fetch:latest

crawl\:past:
	npm run fetch:past

python\:crawl:
	cd python_crawler && python crawler.py

# Docker
docker\:build:
	docker build -t synthoraai-crawler .

docker\:run:
	docker run -p 3000:3000 --env-file .env synthoraai-crawler

# Maintenance
cron\:install:
	chmod +x shell/*.sh
	./shell/install_cron.sh

logs\:clean:
	find logs -name "*.log" -type f -mtime +30 -delete
	@echo "Old logs cleaned"

clean:
	rm -rf .next
	rm -rf node_modules
	rm -rf dist
	rm -rf python_crawler/__pycache__
	@echo "Clean complete"

# Install everything
bootstrap: install
	@echo "Bootstrap complete"
