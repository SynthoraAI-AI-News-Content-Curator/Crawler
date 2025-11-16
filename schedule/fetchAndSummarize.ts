import connectDB from '../lib/mongodb';
import ArticleModel from '../models/Article';
import Crawler from '../utils/crawler';
import newsAPI from '../utils/newsapi';
import summarizer from '../utils/summarizer';
import logger from '../lib/logger';
import { Article } from '../types/article';

const CRAWL_URLS = (process.env.CRAWL_URLS || '').split(',').filter(Boolean);

export async function fetchAndSummarize() {
  const startTime = Date.now();
  let totalArticles = 0;
  let processedArticles = 0;
  let failedArticles = 0;

  try {
    logger.info('Starting scheduled crawl and summarization job');

    // Connect to database
    await connectDB();

    // Initialize crawler
    const crawler = new Crawler({
      maxLinks: 100,
      concurrentLimit: 5,
      retryAttempts: 3,
    });

    // 1. Crawl configured URLs
    logger.info(`Crawling ${CRAWL_URLS.length} configured URLs`);
    const crawledArticles = await crawler.crawlMultiple(CRAWL_URLS);
    totalArticles += crawledArticles.length;

    // 2. Fetch from NewsAPI
    logger.info('Fetching articles from NewsAPI');
    try {
      const newsArticles = await newsAPI.fetchGovernmentNews(50);
      totalArticles += newsArticles.length;
      crawledArticles.push(...newsArticles);
    } catch (error) {
      logger.error('Failed to fetch from NewsAPI', { error });
    }

    // 3. Process and save articles
    logger.info(`Processing ${crawledArticles.length} articles`);

    for (const article of crawledArticles) {
      try {
        // Check if article already exists
        const existing = await ArticleModel.findOne({ url: article.url });
        if (existing) {
          logger.debug(`Article already exists: ${article.url}`);
          continue;
        }

        // Generate summary if content exists
        if (article.content && article.content.length > 100) {
          logger.info(`Generating summary for: ${article.title}`);
          article.summary = await summarizer.summarize(article.content, article.title);

          // Extract topics
          if (!article.topics || article.topics.length === 0) {
            article.topics = await summarizer.extractTopics(article.content);
          }
        }

        // Calculate metadata
        if (article.content) {
          const wordCount = article.content.split(/\s+/).length;
          const readTime = Math.ceil(wordCount / 200); // Average reading speed

          article.metadata = {
            ...article.metadata,
            wordCount,
            readTime,
            language: 'en',
          };
        }

        // Save to database
        await ArticleModel.create(article);
        processedArticles++;
        logger.info(`Saved article: ${article.title}`, { url: article.url });
      } catch (error) {
        failedArticles++;
        logger.error(`Failed to process article: ${article.title}`, {
          error,
          url: article.url,
        });
      }
    }

    // Cleanup
    await crawler.close();

    const duration = Date.now() - startTime;
    const result = {
      success: true,
      totalArticles,
      processedArticles,
      failedArticles,
      duration: Math.round(duration / 1000),
      timestamp: new Date().toISOString(),
    };

    logger.info('Crawl and summarization job completed', result);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error('Crawl and summarization job failed', { error, duration });

    return {
      success: false,
      totalArticles,
      processedArticles,
      failedArticles,
      error: error instanceof Error ? error.message : String(error),
      duration: Math.round(duration / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}

// Run directly if executed as script
if (require.main === module) {
  fetchAndSummarize()
    .then((result) => {
      console.log('Result:', JSON.stringify(result, null, 2));
      process.exit(result.success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}
