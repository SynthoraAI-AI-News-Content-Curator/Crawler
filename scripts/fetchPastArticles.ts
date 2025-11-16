/**
 * Fetch all historical articles from configured sources
 * This script will run indefinitely until stopped manually
 */

import connectDB from '../lib/mongodb';
import ArticleModel from '../models/Article';
import Crawler from '../utils/crawler';
import newsAPI from '../utils/newsapi';
import summarizer from '../utils/summarizer';
import logger from '../lib/logger';
import { Article } from '../types/article';

const CRAWL_URLS = (process.env.CRAWL_URLS || '').split(',').filter(Boolean);
const BATCH_SIZE = 50;
const BATCH_DELAY = 60000; // 1 minute between batches

export async function fetchPastArticles() {
  let batchNumber = 0;
  let totalProcessed = 0;

  try {
    logger.info('Starting historical article fetch (running continuously)');
    await connectDB();

    const crawler = new Crawler({
      maxLinks: 200, // Increased for historical fetch
      concurrentLimit: 10,
      retryAttempts: 5,
    });

    while (true) {
      batchNumber++;
      logger.info(`Processing batch ${batchNumber}`);

      try {
        // Crawl all URLs
        const articles = await crawler.crawlMultiple(CRAWL_URLS);

        // Fetch from NewsAPI with date ranges
        const now = new Date();
        const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days

        const newsArticles = await newsAPI.searchArticles('government OR policy OR legislation', {
          from: from.toISOString().split('T')[0],
          to: now.toISOString().split('T')[0],
          pageSize: BATCH_SIZE,
          sortBy: 'publishedAt',
        });

        articles.push(...newsArticles);

        // Process articles
        for (const article of articles) {
          try {
            const existing = await ArticleModel.findOne({ url: article.url });
            if (existing) {
              continue;
            }

            if (article.content && article.content.length > 100) {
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
            totalProcessed++;

            if (totalProcessed % 10 === 0) {
              logger.info(`Total articles processed: ${totalProcessed}`);
            }
          } catch (error) {
            logger.error(`Failed to process article: ${article.title}`, { error });
          }
        }

        logger.info(`Batch ${batchNumber} complete. Total processed: ${totalProcessed}`);

        // Wait before next batch
        logger.info(`Waiting ${BATCH_DELAY / 1000} seconds before next batch...`);
        await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY));
      } catch (error) {
        logger.error(`Error in batch ${batchNumber}`, { error });
        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY));
      }
    }
  } catch (error) {
    logger.error('Fatal error in fetchPastArticles', { error });
    throw error;
  }
}

// Run if executed directly
if (require.main === module) {
  fetchPastArticles().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
