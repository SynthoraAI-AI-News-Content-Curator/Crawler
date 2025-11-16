# SynthoraAI Crawler Architecture

## Overview

The SynthoraAI Crawler is a sophisticated, multi-layered content aggregation system designed for high performance, reliability, and scalability.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        External Sources                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │Government│  │  NewsAPI │  │  BBC/CNN │  │  Other   │        │
│  │  Websites│  │          │  │  Reuters │  │  Sources │        │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘        │
└───────┼─────────────┼─────────────┼─────────────┼───────────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │       Ingestion Layer              │
        │  ┌──────────────────────────────┐  │
        │  │   Crawler Orchestrator       │  │
        │  │  - Rate Limiting             │  │
        │  │  - Request Queueing          │  │
        │  │  - Load Balancing            │  │
        │  └──────────────────────────────┘  │
        └─────────────────┬─────────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │      Crawling Layer                │
        │  ┌───────────┐  ┌───────────┐     │
        │  │   Axios   │  │ Puppeteer │     │
        │  │ + Cheerio │  │  (Backup) │     │
        │  └─────┬─────┘  └─────┬─────┘     │
        │        └────────┬──────┘           │
        └─────────────────┼──────────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │    Processing Layer                │
        │  ┌──────────────────────────────┐  │
        │  │   Article Extraction         │  │
        │  │   - HTML Parsing             │  │
        │  │   - Metadata Extraction      │  │
        │  │   - Content Cleaning         │  │
        │  └──────────────────────────────┘  │
        │  ┌──────────────────────────────┐  │
        │  │   Validation & Quality       │  │
        │  │   - Schema Validation        │  │
        │  │   - Quality Scoring          │  │
        │  │   - Deduplication            │  │
        │  └──────────────────────────────┘  │
        └─────────────────┬─────────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │       AI Layer                     │
        │  ┌──────────────────────────────┐  │
        │  │   Google Generative AI       │  │
        │  │   - Content Summarization    │  │
        │  │   - Topic Extraction         │  │
        │  │   - Key Rotation             │  │
        │  └──────────────────────────────┘  │
        └─────────────────┬─────────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │      Storage Layer                 │
        │  ┌───────────┐  ┌───────────┐     │
        │  │  MongoDB  │  │   Redis   │     │
        │  │ (Primary) │  │  (Cache)  │     │
        │  └───────────┘  └───────────┘     │
        └────────────────────────────────────┘
```

## Component Architecture

### 1. Ingestion Layer

**Purpose**: Manage incoming crawl requests and distribute workload

**Components**:
- **Crawler Orchestrator**: Coordinates multiple crawl operations
- **Rate Limiter**: Prevents overwhelming external servers
- **Request Queue**: Manages pending crawl requests
- **Load Balancer**: Distributes work across concurrent workers

**Technologies**:
- p-limit for concurrency control
- p-retry for resilient retries
- Custom rate limiting implementation

### 2. Crawling Layer

**Purpose**: Fetch content from external sources

**Components**:

**Primary Method - Axios + Cheerio**:
- Fast static HTML parsing
- Low resource usage
- Suitable for 80% of sources
- Average response time: 1-2 seconds

**Fallback Method - Puppeteer**:
- Handles JavaScript-heavy sites
- Full browser automation
- Higher resource usage
- Average response time: 5-10 seconds
- Triggers on: 403, 429, ECONNRESET errors

**Decision Flow**:
```
Request → Try Axios → Success? → Continue
                   ↓
                  Fail
                   ↓
        Check Error Type
                   ↓
     403/429/ECONNRESET?
                   ↓
            Try Puppeteer
```

### 3. Processing Layer

**Purpose**: Extract, validate, and clean article data

**Components**:

**Article Extraction**:
- Multiple CSS selector strategies
- Intelligent URL resolution
- Metadata extraction
- Image URL handling

**Validation**:
- Zod schema validation
- URL validation
- Content length checks
- Required field verification

**Quality Scoring**:
- Title quality (0-20 points)
- Content quality (0-30 points)
- URL validity (0-25 points)
- Summary presence (0-15 points)
- Source attribution (0-10 points)
- Minimum threshold: 50/100

**Deduplication**:
- URL-based uniqueness
- MongoDB unique index
- Pre-insert checks

### 4. AI Layer

**Purpose**: Generate summaries and extract insights

**Components**:

**Google Generative AI (Gemini Pro)**:
- Content summarization (150-200 words)
- Topic extraction (3-5 topics)
- Multi-key rotation for rate limits
- Retry mechanism with exponential backoff

**Rate Limiting**:
- 1-second delay between requests
- Automatic key rotation
- 3 retry attempts per request

### 5. Storage Layer

**Purpose**: Persist articles and cache data

**MongoDB Schema**:
```javascript
{
  url: String (unique, indexed),
  title: String (indexed, text search),
  content: String (text search),
  summary: String,
  source: String (indexed),
  author: String,
  publishedAt: Date (indexed),
  fetchedAt: Date (indexed),
  topics: [String] (indexed),
  category: String (indexed),
  imageUrl: String,
  metadata: Object
}
```

**Indexes**:
- `url`: Unique index for deduplication
- `fetchedAt`: Sorted retrieval
- `source + fetchedAt`: Compound index
- `topics`: Multi-key index
- `title + content`: Text search index

**Redis Cache** (Optional):
- Article list caching
- Crawl results caching
- Rate limiting state
- TTL: 1 hour

## Data Flow

### Crawl Operation

```
1. Start Crawl
   ↓
2. Load URLs from config
   ↓
3. Initialize Metrics Collector
   ↓
4. For each URL:
   a. Check rate limit
   b. Try Axios crawl
   c. On failure: Try Puppeteer
   d. Extract articles
   e. Record metrics
   ↓
5. Fetch from NewsAPI
   ↓
6. Merge results
   ↓
7. For each article:
   a. Validate data
   b. Check quality
   c. Check duplicates
   d. Generate summary (if needed)
   e. Extract topics
   f. Save to MongoDB
   ↓
8. Generate metrics report
   ↓
9. Return results
```

### Scheduled Crawl

```
Vercel Cron (6:00 AM UTC)
   ↓
POST /api/scheduled/fetchAndSummarize
   ↓
Execute fetchAndSummarize()
   ↓
Crawl configured URLs
   ↓
Fetch NewsAPI articles
   ↓
Process & save articles
   ↓
Return metrics
```

## Scaling Strategy

### Horizontal Scaling

**Serverless Deployment**:
- Vercel Functions (5-minute timeout)
- Auto-scaling based on load
- Geographic distribution
- Cold start optimization

**Concurrent Processing**:
- Configurable concurrency limit (default: 5)
- p-limit for controlled parallelism
- Batch processing for large sets

### Vertical Scaling

**Resource Optimization**:
- Puppeteer only when necessary
- Connection pooling for MongoDB
- Redis caching to reduce DB load
- Efficient data structures

### Database Scaling

**MongoDB**:
- Sharding by source or date
- Read replicas for queries
- Connection pooling
- Index optimization

**Redis**:
- Separate cache instance
- Master-replica setup
- Automatic failover

## Error Handling

### Retry Strategy

```javascript
pRetry(operation, {
  retries: 3,
  onFailedAttempt: (error) => {
    logger.warn(`Retry ${error.attemptNumber}`);
  }
})
```

### Error Categories

1. **Network Errors**: Retry with exponential backoff
2. **Rate Limits**: Switch API keys, wait, or queue
3. **Invalid Data**: Log and skip
4. **Database Errors**: Retry with delay
5. **AI Errors**: Use fallback summarization

### Logging

**Levels**:
- `error`: Critical failures
- `warn`: Recoverable issues
- `info`: Normal operations
- `debug`: Detailed debugging

**Destinations**:
- Console (development)
- File (logs/crawler.log)
- Error file (logs/error.log)
- External service (optional)

## Security

### Authentication

- API key validation
- Cron secret for scheduled jobs
- IP-based rate limiting

### Data Sanitization

- HTML tag removal
- SQL injection prevention
- XSS protection
- URL validation

### Secrets Management

- Environment variables
- Vercel secrets
- AWS Secrets Manager (optional)
- Azure Key Vault (optional)

## Monitoring

### Metrics

- Total articles crawled
- Success/failure rates
- Average response times
- Quality scores
- Error rates by type
- API usage statistics

### Health Checks

```
GET /api/health
{
  status: "healthy",
  mongodb: "connected",
  timestamp: "2024-01-15T12:00:00Z"
}
```

### Alerts

- High error rates
- Database connection failures
- Rate limit exhaustion
- Quality score drops

## Performance Optimization

### Techniques

1. **Concurrent Processing**: Process multiple URLs simultaneously
2. **Caching**: Redis cache for frequent queries
3. **Connection Pooling**: Reuse database connections
4. **Lazy Loading**: Load resources only when needed
5. **Batch Operations**: Group database writes
6. **Index Optimization**: Strategic MongoDB indexes

### Benchmarks

- Axios crawl: 1-2 seconds per page
- Puppeteer crawl: 5-10 seconds per page
- AI summarization: 2-3 seconds per article
- Database save: <100ms per article

## Future Enhancements

1. **ML-Based Source Discovery**: Automatically find new sources
2. **Advanced NLP**: Better topic extraction and classification
3. **Real-time Processing**: WebSocket-based live updates
4. **Distributed Crawling**: Multi-region deployment
5. **Advanced Analytics**: Trending topics, sentiment analysis
6. **GraphQL API**: More flexible data querying
7. **Browser Extension**: Manual article submission
8. **Mobile Apps**: Native iOS/Android crawlers

## Technology Stack

### Core

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.4
- **Framework**: Next.js 14
- **Alternative**: Python 3.11+

### Crawling

- **HTTP Client**: Axios
- **HTML Parser**: Cheerio
- **Browser Automation**: Puppeteer
- **Python Alternative**: Playwright + BeautifulSoup

### AI & Data

- **AI**: Google Generative AI (Gemini Pro)
- **Database**: MongoDB (Mongoose ODM)
- **Cache**: Redis (ioredis)
- **Validation**: Zod

### DevOps

- **Deployment**: Vercel
- **CI/CD**: GitHub Actions
- **Containerization**: Docker + Docker Compose
- **Monitoring**: Winston (logging)

---

**Last Updated**: 2024-01-15
**Version**: 2.0.0
**Maintained by**: SynthoraAI Team
