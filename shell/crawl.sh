#!/bin/bash

###############################################################################
# SynthoraAI Crawler - Manual Crawl Script
# Executes the main crawler and logs results
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_DIR="$ROOT_DIR/logs"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="$LOG_DIR/crawl_$TIMESTAMP.log"

# Create logs directory
mkdir -p "$LOG_DIR"

echo "======================================"
echo "SynthoraAI Crawler"
echo "Started at: $(date)"
echo "======================================"

# Load environment variables
if [ -f "$ROOT_DIR/.env" ]; then
    export $(cat "$ROOT_DIR/.env" | grep -v '^#' | xargs)
    echo "Loaded environment variables"
fi

# Run crawler
echo "Starting crawler..."
cd "$ROOT_DIR"

if command -v npm &> /dev/null; then
    npm run crawl 2>&1 | tee "$LOG_FILE"
else
    npx ts-node schedule/fetchAndSummarize.ts 2>&1 | tee "$LOG_FILE"
fi

EXIT_CODE=${PIPESTATUS[0]}

echo "======================================"
echo "Crawl completed at: $(date)"
echo "Exit code: $EXIT_CODE"
echo "Log file: $LOG_FILE"
echo "======================================"

exit $EXIT_CODE
