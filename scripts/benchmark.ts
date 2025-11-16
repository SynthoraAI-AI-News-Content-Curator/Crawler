/**
 * Performance Benchmark Script
 * Tests crawler performance and identifies bottlenecks
 */

import Crawler from '../utils/crawler';
import logger from '../lib/logger';

const TEST_URLS = [
  'https://www.bbc.com/news',
  'https://www.reuters.com',
  'https://www.apnews.com',
  'https://www.npr.org/sections/news/',
];

interface BenchmarkResult {
  url: string;
  method: 'axios' | 'puppeteer';
  duration: number;
  articlesFound: number;
  success: boolean;
  error?: string;
}

async function runBenchmark() {
  logger.info('Starting crawler benchmark...');
  const results: BenchmarkResult[] = [];

  const crawler = new Crawler({
    maxLinks: 20,
    timeout: 30000,
    retryAttempts: 1,
  });

  // Test each URL with both methods
  for (const url of TEST_URLS) {
    // Test Axios method
    try {
      const startTime = Date.now();
      const articles = await crawler.crawlWithAxios(url);
      const duration = Date.now() - startTime;

      results.push({
        url,
        method: 'axios',
        duration,
        articlesFound: articles.length,
        success: true,
      });

      logger.info(`Axios: ${url} - ${duration}ms - ${articles.length} articles`);
    } catch (error) {
      results.push({
        url,
        method: 'axios',
        duration: 0,
        articlesFound: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Wait between requests
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Test Puppeteer method
    try {
      const startTime = Date.now();
      const articles = await crawler.crawlWithPuppeteer(url);
      const duration = Date.now() - startTime;

      results.push({
        url,
        method: 'puppeteer',
        duration,
        articlesFound: articles.length,
        success: true,
      });

      logger.info(`Puppeteer: ${url} - ${duration}ms - ${articles.length} articles`);
    } catch (error) {
      results.push({
        url,
        method: 'puppeteer',
        duration: 0,
        articlesFound: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  await crawler.close();

  // Calculate statistics
  const axiosResults = results.filter((r) => r.method === 'axios' && r.success);
  const puppeteerResults = results.filter((r) => r.method === 'puppeteer' && r.success);

  const avgAxiosTime = axiosResults.reduce((sum, r) => sum + r.duration, 0) / axiosResults.length;
  const avgPuppeteerTime =
    puppeteerResults.reduce((sum, r) => sum + r.duration, 0) / puppeteerResults.length;

  const avgAxiosArticles =
    axiosResults.reduce((sum, r) => sum + r.articlesFound, 0) / axiosResults.length;
  const avgPuppeteerArticles =
    puppeteerResults.reduce((sum, r) => sum + r.articlesFound, 0) / puppeteerResults.length;

  const summary = {
    totalTests: results.length,
    axios: {
      successCount: axiosResults.length,
      avgDuration: Math.round(avgAxiosTime),
      avgArticles: Math.round(avgAxiosArticles),
      successRate: `${((axiosResults.length / (results.length / 2)) * 100).toFixed(2)}%`,
    },
    puppeteer: {
      successCount: puppeteerResults.length,
      avgDuration: Math.round(avgPuppeteerTime),
      avgArticles: Math.round(avgPuppeteerArticles),
      successRate: `${((puppeteerResults.length / (results.length / 2)) * 100).toFixed(2)}%`,
    },
    speedComparison: {
      axiosFaster: avgAxiosTime < avgPuppeteerTime,
      difference: `${Math.abs(avgAxiosTime - avgPuppeteerTime).toFixed(0)}ms`,
      ratio: `${(avgPuppeteerTime / avgAxiosTime).toFixed(2)}x`,
    },
    recommendation:
      avgAxiosTime < avgPuppeteerTime * 0.7
        ? 'Use Axios for most crawls, Puppeteer as fallback'
        : 'Results similar, use Axios for speed',
  };

  console.log('\n' + '='.repeat(80));
  console.log('BENCHMARK RESULTS');
  console.log('='.repeat(80));
  console.log(JSON.stringify(summary, null, 2));
  console.log('='.repeat(80) + '\n');

  return { results, summary };
}

// Run if executed directly
if (require.main === module) {
  runBenchmark()
    .then(() => {
      console.log('\nBenchmark completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\nBenchmark failed:', error);
      process.exit(1);
    });
}

export default runBenchmark;
