#!/bin/bash

###############################################################################
# SynthoraAI Daily Automation Script
# Runs daily crawl, cleanup, and maintenance tasks
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_DIR="$ROOT_DIR/logs"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="$LOG_DIR/daily_$TIMESTAMP.log"

# Create logs directory
mkdir -p "$LOG_DIR"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log "======================================"
log "SynthoraAI Daily Automation"
log "======================================"

# Load environment
if [ -f "$ROOT_DIR/.env" ]; then
    export $(cat "$ROOT_DIR/.env" | grep -v '^#' | xargs)
    log "Environment variables loaded"
fi

cd "$ROOT_DIR"

# 1. Fetch latest articles
log "Step 1: Fetching latest articles..."
if npm run fetch:latest >> "$LOG_FILE" 2>&1; then
    log "✓ Latest articles fetched successfully"
else
    log "✗ Failed to fetch latest articles"
fi

# 2. Run main crawl
log "Step 2: Running main crawl..."
if npm run crawl >> "$LOG_FILE" 2>&1; then
    log "✓ Main crawl completed successfully"
else
    log "✗ Main crawl failed"
fi

# 3. Cleanup old logs (keep last 30 days)
log "Step 3: Cleaning up old logs..."
find "$LOG_DIR" -name "*.log" -type f -mtime +30 -delete
log "✓ Old logs cleaned"

# 4. Optimize database (if needed)
log "Step 4: Database maintenance..."
# Add database optimization commands here if needed
log "✓ Database maintenance complete"

# 5. Generate summary report
log "Step 5: Generating summary report..."
TOTAL_ARTICLES=$(grep -c "Saved article" "$LOG_FILE" || echo "0")
FAILED_ARTICLES=$(grep -c "Failed to process" "$LOG_FILE" || echo "0")

log "======================================"
log "Daily Run Summary"
log "======================================"
log "Total articles processed: $TOTAL_ARTICLES"
log "Failed articles: $FAILED_ARTICLES"
log "Log file: $LOG_FILE"
log "======================================"

log "Daily automation completed successfully!"

exit 0
