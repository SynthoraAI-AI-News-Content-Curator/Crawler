#!/bin/bash

###############################################################################
# Install Cron Job for SynthoraAI Crawler
# Sets up automated daily crawling
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DAILY_SCRIPT="$SCRIPT_DIR/daily.sh"

# Make scripts executable
chmod +x "$SCRIPT_DIR"/*.sh

# Cron job: Run daily at 6:00 AM
CRON_SCHEDULE="0 6 * * *"
CRON_JOB="$CRON_SCHEDULE $DAILY_SCRIPT >> $SCRIPT_DIR/../logs/daily.log 2>&1"

# Check if cron job already exists
if crontab -l 2>/dev/null | grep -F "$DAILY_SCRIPT" > /dev/null; then
    echo "Cron job already exists. Updating..."
    crontab -l 2>/dev/null | grep -v "$DAILY_SCRIPT" | crontab -
fi

# Add new cron job
(crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -

echo "======================================"
echo "Cron Job Installed Successfully!"
echo "======================================"
echo "Schedule: $CRON_SCHEDULE (6:00 AM daily)"
echo "Script: $DAILY_SCRIPT"
echo ""
echo "To view cron jobs: crontab -l"
echo "To remove: crontab -e"
echo "======================================"
