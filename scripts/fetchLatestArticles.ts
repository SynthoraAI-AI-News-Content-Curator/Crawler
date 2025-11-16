/**
 * Fetch only the latest articles from configured sources
 * This is a one-time run script for getting the most recent content
 */

import connectDB from '../lib/mongodb';
import ArticleModel from '../models/Article';
import Crawler from '../utils/crawler';
import newsAPI from '../utils/newsapi';
import summarizer from '../utils/summarizer';
import logger from '../lib/logger';
import { Article } from '../types/article';

const CRAWL_URLS = (process.env.CRAWL_URLS || '').split(',').filter(Boolean);

export async function fetchLatestArticles() {
  const startTime = Date.now();
  let totalArticles = 0;
  let processedArticles = 0;
  let failedArticles = 0;

  try {
    logger.info('Fetching latest articles (one-time run)');
    await connectDB();

    const crawler = new Crawler({
      maxLinks: 50, // Limit to recent articles
      concurrentLimit: 5,
      retryAttempts: 3,
    });

    // 1. Crawl configured URLs
    logger.info(`Crawling ${CRAWL_URLS.length} URLs for latest articles`);
    const crawledArticles = await crawler.crawlMultiple(CRAWL_URLS);
    totalArticles += crawledArticles.length;

    // 2. Fetch today's headlines from NewsAPI
    logger.info('Fetching latest headlines from NewsAPI');
    try {
      const headlines = await newsAPI.fetchTopHeadlines('us', undefined, 50);
      totalArticles += headlines.length;
      crawledArticles.push(...headlines);
    } catch (error) {
      logger.error('Failed to fetch NewsAPI headlines', { error });
    }

    // 3. Search for latest government news
    try {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const govNews = await newsAPI.searchArticles('government', {
        from: yesterday.toISOString().split('T')[0],
        to: now.toISOString().split('T')[0],
        sortBy: 'publishedAt',
        pageSize: 30,
      });

      totalArticles += govNews.length;
      crawledArticles.push(...govNews);
    } catch (error) {
      logger.error('Failed to fetch latest government news', { error });
    }

    // 4. Process and save articles
    logger.info(`Processing ${crawledArticles.length} latest articles`);

    // Sort by published date (newest first)
    crawledArticles.sort((a, b) => {
      const dateA = a.publishedAt || a.fetchedAt;
      const dateB = b.publishedAt || b.fetchedAt;
      return dateB.getTime() - dateA.getTime();
    });

    for (const article of crawledArticles) {
      try {
        const existing = await ArticleModel.findOne({ url: article.url });
        if (existing) {
          logger.debug(`Article already exists: ${article.url}`);
          continue;
        }

        if (article.content && article.content.length > 100) {
          logger.info(`Generating summary for: ${article.title}`);
          article.summary = await summarizer.summarize(article.content, article.title);
          article.topics = await summarizer.extractTopics(article.content);

          const wordCount = article.content.split(/\s+/).length;
          article.metadata = {
            ...article.metadata,
            wordCount,
            readTime: Math.ceil(wordCount / 200),
            language: 'en',
          };
        }

        await ArticleModel.create(article);
        processedArticles++;
        logger.info(`Saved latest article: ${article.title}`, { url: article.url });

        // Rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        failedArticles++;
        logger.error(`Failed to process article: ${article.title}`, { error });
      }
    }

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

    logger.info('Latest articles fetch completed', result);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error('Latest articles fetch failed', { error, duration });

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

// Run if executed directly
if (require.main === module) {
  fetchLatestArticles()
    .then((result) => {
      console.log('Result:', JSON.stringify(result, null, 2));
      process.exit(result.success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}
