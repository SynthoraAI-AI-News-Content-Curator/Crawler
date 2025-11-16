# Python Crawler for SynthoraAI

Alternative crawler implementation using Python, Playwright, and BeautifulSoup.

## Features

- **Dual Crawling Strategy**: Uses `requests` for static content (fast) and falls back to `Playwright` for dynamic content
- **AI Summarization**: Integrates with Google Generative AI for content summarization
- **MongoDB Integration**: Stores articles in MongoDB with deduplication
- **Robust Error Handling**: Comprehensive logging and retry mechanisms
- **Article Extraction**: Smart extraction of article links and metadata

## Installation

1. Install Python dependencies:

```bash
cd python_crawler
pip install -r requirements.txt
```

2. Install Playwright browsers:

```bash
playwright install chromium
```

3. Configure environment variables:

Create a `.env` file in the project root with:

```env
MONGODB_URI=your_mongodb_uri
GOOGLE_AI_API_KEY=your_google_ai_key
CRAWL_URLS=https://example.com,https://example2.com
CRAWL_MAX_LINKS=100
```

## Usage

### Run the crawler:

```bash
python crawler.py
```

### Use as a module:

```python
from crawler import ArticleCrawler
import asyncio

async def run():
    crawler = ArticleCrawler()
    result = await crawler.run()
    print(result)

asyncio.run(run())
```

## Architecture

- **ArticleCrawler**: Main class handling crawling, extraction, and storage
- **crawl_with_playwright()**: Uses Playwright for JavaScript-heavy sites
- **crawl_with_requests()**: Uses requests + BeautifulSoup for static sites
- **extract_articles()**: Parses HTML and extracts article metadata
- **summarize_article()**: Generates AI summaries using Google Gemini
- **save_article()**: Stores articles in MongoDB with deduplication

## Logging

Logs are written to:
- `crawler.log` (file)
- `stdout` (console)

## Performance

- Requests-based crawling: ~1-2 seconds per page
- Playwright-based crawling: ~5-10 seconds per page
- AI summarization: ~2-3 seconds per article

## Error Handling

The crawler handles:
- Connection errors
- Timeout errors
- Invalid URLs
- Duplicate articles
- AI API rate limits

All errors are logged for debugging.
