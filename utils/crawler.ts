import axios, { AxiosError } from 'axios';
import * as cheerio from 'cheerio';
import puppeteer, { Browser, Page } from 'puppeteer';
import pRetry from 'p-retry';
import pLimit from 'p-limit';
import { Article, CrawlerConfig, CrawlError } from '../types/article';
import logger, { logCrawlStart, logCrawlSuccess, logCrawlError } from '../lib/logger';

const DEFAULT_CONFIG: CrawlerConfig = {
  maxLinks: parseInt(process.env.CRAWL_MAX_LINKS || '100'),
  timeout: parseInt(process.env.CRAWL_TIMEOUT || '30000'),
  retryAttempts: parseInt(process.env.CRAWL_RETRY_ATTEMPTS || '3'),
  concurrentLimit: parseInt(process.env.CRAWL_CONCURRENT_LIMIT || '5'),
  usePuppeteer: false,
  headless: process.env.PUPPETEER_HEADLESS !== 'false',
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
};

export class Crawler {
  private config: CrawlerConfig;
  private browser: Browser | null = null;
  private errors: CrawlError[] = [];

  constructor(config?: Partial<CrawlerConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Crawl a single URL using Axios and Cheerio
   */
  async crawlWithAxios(url: string): Promise<Article[]> {
    logCrawlStart(url);

    try {
      const response = await pRetry(
        async () => {
          const res = await axios.get(url, {
            timeout: this.config.timeout,
            headers: {
              'User-Agent': this.config.userAgent || DEFAULT_CONFIG.userAgent,
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.5',
              'Accept-Encoding': 'gzip, deflate, br',
              DNT: '1',
              Connection: 'keep-alive',
              'Upgrade-Insecure-Requests': '1',
            },
          });

          if (res.status !== 200) {
            throw new Error(`HTTP ${res.status}: ${res.statusText}`);
          }

          return res;
        },
        {
          retries: this.config.retryAttempts || 3,
          onFailedAttempt: (error) => {
            logger.warn(`Retry attempt ${error.attemptNumber} for ${url}`, {
              error: error.message,
            });
          },
        }
      );

      const $ = cheerio.load(response.data);
      const articles = this.extractArticles($, url);

      logCrawlSuccess(url, articles.length);
      return articles;
    } catch (error) {
      logCrawlError(url, error);
      this.errors.push({
        url,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });

      // Fallback to Puppeteer if Axios fails
      if (this.shouldUsePuppeteerFallback(error)) {
        logger.info(`Falling back to Puppeteer for ${url}`);
        return this.crawlWithPuppeteer(url);
      }

      return [];
    }
  }

  /**
   * Crawl a single URL using Puppeteer
   */
  async crawlWithPuppeteer(url: string): Promise<Article[]> {
    let page: Page | null = null;

    try {
      if (!this.browser) {
        this.browser = await puppeteer.launch({
          headless: this.config.headless,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
          ],
        });
      }

      page = await this.browser.newPage();
      await page.setUserAgent(this.config.userAgent || DEFAULT_CONFIG.userAgent!);
      await page.setViewport({ width: 1920, height: 1080 });

      await pRetry(
        async () => {
          await page!.goto(url, {
            waitUntil: 'networkidle2',
            timeout: this.config.timeout,
          });
        },
        {
          retries: this.config.retryAttempts || 3,
          onFailedAttempt: (error) => {
            logger.warn(`Puppeteer retry attempt ${error.attemptNumber} for ${url}`, {
              error: error.message,
            });
          },
        }
      );

      const html = await page.content();
      const $ = cheerio.load(html);
      const articles = this.extractArticles($, url);

      await page.close();
      logCrawlSuccess(url, articles.length);
      return articles;
    } catch (error) {
      if (page) await page.close();
      logCrawlError(url, error);
      this.errors.push({
        url,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      });
      return [];
    }
  }

  /**
   * Extract article links and metadata from parsed HTML
   */
  private extractArticles($: cheerio.CheerioAPI, sourceUrl: string): Article[] {
    const articles: Article[] = [];
    const seenUrls = new Set<string>();

    // Common article selectors
    const selectors = [
      'article a[href]',
      '.article a[href]',
      '.post a[href]',
      '.news-item a[href]',
      'a.article-link',
      'a.news-link',
      'h2 a[href]',
      'h3 a[href]',
      '.content a[href]',
      'main a[href]',
    ];

    selectors.forEach((selector) => {
      $(selector).each((_, element) => {
        try {
          const $el = $(element);
          const href = $el.attr('href');

          if (!href || seenUrls.has(href)) return;

          const absoluteUrl = this.resolveUrl(href, sourceUrl);
          if (!this.isValidArticleUrl(absoluteUrl)) return;

          seenUrls.add(absoluteUrl);

          const title = $el.text().trim() || $el.attr('title') || 'Untitled';
          const imageUrl = $el.find('img').attr('src') || '';
          const description = $el.attr('aria-label') || $el.closest('article').find('p').first().text().trim();

          articles.push({
            url: absoluteUrl,
            title: this.cleanText(title),
            content: this.cleanText(description),
            source: new URL(sourceUrl).hostname,
            fetchedAt: new Date(),
            imageUrl: imageUrl ? this.resolveUrl(imageUrl, sourceUrl) : undefined,
            metadata: {
              sourceUrl,
              crawlMethod: 'cheerio',
            },
          });
        } catch (err) {
          logger.debug(`Failed to parse article element`, { error: err });
        }
      });
    });

    return articles.slice(0, this.config.maxLinks);
  }

  /**
   * Crawl multiple URLs concurrently
   */
  async crawlMultiple(urls: string[]): Promise<Article[]> {
    const limit = pLimit(this.config.concurrentLimit || 5);
    const allArticles: Article[] = [];

    const promises = urls.map((url) =>
      limit(async () => {
        const articles = await this.crawlWithAxios(url);
        allArticles.push(...articles);
        return articles;
      })
    );

    await Promise.allSettled(promises);

    return allArticles;
  }

  /**
   * Cleanup resources
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Get crawl errors
   */
  getErrors(): CrawlError[] {
    return this.errors;
  }

  /**
   * Clear errors
   */
  clearErrors(): void {
    this.errors = [];
  }

  // Helper methods

  private resolveUrl(href: string, baseUrl: string): string {
    try {
      const url = new URL(href, baseUrl);
      return url.toString();
    } catch {
      return '';
    }
  }

  private isValidArticleUrl(url: string): boolean {
    if (!url) return false;

    try {
      const parsed = new URL(url);

      // Exclude non-HTTP protocols
      if (!['http:', 'https:'].includes(parsed.protocol)) return false;

      // Exclude common non-article extensions
      const excludedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.zip', '.mp4', '.mp3'];
      if (excludedExtensions.some((ext) => parsed.pathname.toLowerCase().endsWith(ext))) return false;

      // Exclude social media share links
      const excludedPaths = ['/share', '/print', '/email', '#'];
      if (excludedPaths.some((path) => url.includes(path))) return false;

      return true;
    } catch {
      return false;
    }
  }

  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .trim();
  }

  private shouldUsePuppeteerFallback(error: any): boolean {
    if (error instanceof AxiosError) {
      const status = error.response?.status;
      const code = error.code;

      // Use Puppeteer for 403, 429, or connection errors
      return status === 403 || status === 429 || code === 'ECONNRESET' || code === 'ETIMEDOUT';
    }

    return false;
  }
}

export default Crawler;
