# SynthoraAI Crawler

**Intelligent Content Aggregation System for Government Articles & News**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-yellow.svg)](https://www.python.org/)

> **SynthoraAI** - Synthesizing the world's news & information through AI

## Overview

The SynthoraAI Crawler is a sophisticated, production-ready content aggregation system designed to automatically collect, process, and summarize government articles and news from multiple sources. Built with modern technologies and AI-powered summarization, it serves as the data ingestion layer for the SynthoraAI platform.

### Key Features

- 🚀 **Dual Implementation**: Node.js/TypeScript and Python versions for maximum flexibility
- 🤖 **AI-Powered**: Google Generative AI (Gemini) for intelligent content summarization
- 🔄 **Smart Crawling**: Axios + Cheerio for static content, Puppeteer fallback for dynamic sites
- 📊 **MongoDB Storage**: Efficient article storage with automatic deduplication
- ⏰ **Scheduled Updates**: Automated crawling via Vercel cron (twice daily)
- 🌐 **NewsAPI Integration**: Access to 50,000+ news sources worldwide
- 🐳 **Docker Ready**: Containerized deployment support
- 📈 **Production-Grade**: Comprehensive logging, error handling, and retry mechanisms

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     SynthoraAI Crawler                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Web Sources │  │   NewsAPI    │  │  Government  │      │
│  │   Crawling   │  │  Integration │  │    Sites     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│         └──────────────────┼──────────────────┘              │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  Crawler Core  │                        │
│                    │  - Axios       │                        │
│                    │  - Cheerio     │                        │
│                    │  - Puppeteer   │                        │
│                    └───────┬────────┘                        │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │ AI Summarizer  │                        │
│                    │  (Gemini Pro)  │                        │
│                    └───────┬────────┘                        │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │    MongoDB     │                        │
│                    │   (Articles)   │                        │
│                    └────────────────┘                        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Python 3.11+ (for Python crawler)
- MongoDB (local or cloud)
- Google AI API key
- NewsAPI key (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/SynthoraAI-AI-News-Content-Curator/Crawler.git
cd Crawler

# Install dependencies
npm install

# Install Python dependencies (optional)
cd python_crawler
pip install -r requirements.txt
playwright install chromium
cd ..

# Configure environment variables
cp .env.example .env
# Edit .env with your API keys and configuration
```

### Configuration

Create a `.env` file in the root directory:

```env
# MongoDB
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/synthoraai

# Google AI
GOOGLE_AI_API_KEY=your_google_ai_api_key
GOOGLE_AI_API_KEY1=backup_key_optional

# NewsAPI
NEWS_API_KEY=your_news_api_key

# Crawler Settings
CRAWL_URLS=https://www.state.gov/press-releases/,https://www.bbc.com/news
CRAWL_MAX_LINKS=100
CRAWL_TIMEOUT=30000
CRAWL_RETRY_ATTEMPTS=3
CRAWL_CONCURRENT_LIMIT=5

# Environment
NODE_ENV=development
PORT=3000
```

### Running Locally

```bash
# Development server (Next.js UI)
npm run dev

# Run crawler manually
npm run crawl

# Fetch latest articles
npm run fetch:latest

# Fetch historical articles (runs continuously)
npm run fetch:past

# Run Python crawler
cd python_crawler && python crawler.py
```

Visit http://localhost:3000 to see the crawler dashboard.

## Usage

### Manual Crawling

```bash
# Using npm scripts
npm run crawl

# Using Makefile
make crawl

# Using shell script
./shell/crawl.sh
```

### Scheduled Crawling

The crawler runs automatically on Vercel:
- **Daily crawl**: 6:00 AM UTC (`/api/scheduled/fetchAndSummarize`)
- **Latest articles**: Every 6 hours (`/api/scheduled/fetchLatest`)

To set up local cron:

```bash
make cron:install
# or
./shell/install_cron.sh
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check and status |
| `/api/crawl` | POST | Manual crawl trigger |
| `/api/scheduled/fetchAndSummarize` | GET | Full crawl job |
| `/api/scheduled/fetchLatest` | GET | Latest articles only |

### Python Crawler

```bash
# Run Python crawler
cd python_crawler
python crawler.py

# Or via Makefile
make python:crawl
```

The Python crawler offers:
- Playwright for JavaScript-heavy sites
- BeautifulSoup for HTML parsing
- Async/await for concurrent crawling
- Same MongoDB storage as Node.js version

## Project Structure

```
Crawler/
├── lib/                    # Shared libraries
│   ├── logger.ts          # Winston logging
│   └── mongodb.ts         # MongoDB connection
├── models/                # MongoDB models
│   └── Article.ts         # Article schema
├── pages/                 # Next.js pages
│   ├── api/              # API routes
│   │   ├── crawl.ts      # Manual crawl endpoint
│   │   ├── health.ts     # Health check
│   │   └── scheduled/    # Cron endpoints
│   └── index.tsx         # Dashboard UI
├── python_crawler/        # Python implementation
│   ├── crawler.py        # Main crawler
│   ├── requirements.txt  # Python deps
│   └── README.md         # Python docs
├── schedule/              # Scheduled jobs
│   └── fetchAndSummarize.ts
├── scripts/               # Utility scripts
│   ├── fetchLatestArticles.ts
│   └── fetchPastArticles.ts
├── shell/                 # Shell scripts
│   ├── crawl.sh          # Manual crawl
│   ├── daily.sh          # Daily automation
│   └── install_cron.sh   # Cron setup
├── types/                 # TypeScript types
│   └── article.ts
├── utils/                 # Utilities
│   ├── crawler.ts        # Main crawler class
│   ├── newsapi.ts        # NewsAPI client
│   └── summarizer.ts     # AI summarizer
├── .env.example          # Environment template
├── Dockerfile            # Docker config
├── docker-compose.yml    # Docker Compose
├── Makefile              # Make targets
├── package.json          # Node.js config
├── tsconfig.json         # TypeScript config
├── vercel.json           # Vercel config
└── README.md             # This file
```

## Development

### Testing

```bash
# Run tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format

# Type check
npm run type-check
```

### Building

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Deployment

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Configure environment variables in Vercel dashboard.

### Docker Deployment

```bash
# Build image
docker build -t synthoraai-crawler .

# Run container
docker run -p 3000:3000 --env-file .env synthoraai-crawler

# Or use Docker Compose
docker-compose up -d
```

### Using Makefile

```bash
# Build Docker image
make docker:build

# Run Docker container
make docker:run
```

## Advanced Features

### Custom Crawler Configuration

```typescript
import Crawler from './utils/crawler';

const crawler = new Crawler({
  maxLinks: 50,
  timeout: 60000,
  retryAttempts: 5,
  concurrentLimit: 10,
  usePuppeteer: true,
  headless: true,
});

const articles = await crawler.crawlWithPuppeteer('https://example.com');
```

### NewsAPI Integration

```typescript
import newsAPI from './utils/newsapi';

// Fetch top headlines
const headlines = await newsAPI.fetchTopHeadlines('us', 'politics', 50);

// Search articles
const articles = await newsAPI.searchArticles('government', {
  from: '2024-01-01',
  to: '2024-12-31',
  sortBy: 'publishedAt',
});
```

### AI Summarization

```typescript
import summarizer from './utils/summarizer';

// Summarize content
const summary = await summarizer.summarize(articleContent, articleTitle);

// Extract topics
const topics = await summarizer.extractTopics(articleContent);

// Batch summarization
const summaries = await summarizer.summarizeBatch([
  { content: 'Article 1...', title: 'Title 1' },
  { content: 'Article 2...', title: 'Title 2' },
]);
```

## Monitoring & Logging

Logs are stored in the `logs/` directory:
- `crawler.log` - All crawler operations
- `error.log` - Error-level logs only
- `exceptions.log` - Unhandled exceptions
- `rejections.log` - Unhandled promise rejections

Log levels: `error`, `warn`, `info`, `debug`

```bash
# View recent logs
tail -f logs/crawler.log

# Clean old logs (30+ days)
make logs:clean
```

## Troubleshooting

### Common Issues

**MongoDB Connection Errors**
```bash
# Check connection string
echo $MONGODB_URI

# Test connection
node -e "require('./lib/mongodb').default()"
```

**Puppeteer Errors**
```bash
# Install dependencies (Linux)
sudo apt-get install -y chromium-browser

# Set executable path
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
```

**Rate Limiting**
- Use multiple API keys (GOOGLE_AI_API_KEY1, GOOGLE_AI_API_KEY2)
- Adjust `CRAWL_CONCURRENT_LIMIT` to reduce parallel requests
- Increase delays between requests in code

## Performance Optimization

- **Caching**: Implement Redis caching for frequently accessed data
- **Parallelization**: Adjust `CRAWL_CONCURRENT_LIMIT` based on server capacity
- **Rate Limiting**: Use API key rotation to avoid rate limits
- **Content Filtering**: Use selective crawling to reduce processing time

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Related Repositories

- **Backend**: [AI-Content-Curator-Backend](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/backend) - RESTful API & storage
- **Frontend**: [SynthoraAI-Frontend](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/frontend) - User interface
- **Newsletter**: [AICC-Newsletter](https://github.com/hoangsonww/AI-Gov-Content-Curator/tree/main/newsletters) - Email updates
- **Main Repository**: [AI-Gov-Content-Curator](https://github.com/hoangsonww/AI-Gov-Content-Curator) - Full monorepo

## Live Deployments

- **Crawler**: https://ai-content-curator-crawler.vercel.app
- **Backend**: https://ai-content-curator-backend.vercel.app
- **Frontend**: https://synthoraai.vercel.app
- **Newsletter**: https://ai-content-curator-newsletters.vercel.app

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

- **Email**: hoangson091104@gmail.com
- **Website**: https://sonnguyenhoang.com
- **Issues**: [GitHub Issues](https://github.com/SynthoraAI-AI-News-Content-Curator/Crawler/issues)

## Acknowledgments

- Google Generative AI for summarization capabilities
- NewsAPI for news aggregation
- Vercel for deployment infrastructure
- MongoDB for data storage
- The open-source community

---

**SynthoraAI** - Synthesizing the world's news & information through AI 🚀

Made with ❤️ by the SynthoraAI Team
