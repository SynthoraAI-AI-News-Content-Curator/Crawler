/**
 * Performance Metrics and Monitoring
 */

import logger from './logger';

export interface CrawlMetrics {
  startTime: number;
  endTime?: number;
  duration?: number;
  totalUrls: number;
  successfulCrawls: number;
  failedCrawls: number;
  articlesFound: number;
  articlesProcessed: number;
  articlesSaved: number;
  errors: string[];
  averageResponseTime?: number;
}

export class MetricsCollector {
  private metrics: Map<string, CrawlMetrics> = new Map();

  startCrawl(id: string, totalUrls: number): void {
    this.metrics.set(id, {
      startTime: Date.now(),
      totalUrls,
      successfulCrawls: 0,
      failedCrawls: 0,
      articlesFound: 0,
      articlesProcessed: 0,
      articlesSaved: 0,
      errors: [],
    });
  }

  recordSuccess(id: string, articlesFound: number): void {
    const metric = this.metrics.get(id);
    if (metric) {
      metric.successfulCrawls++;
      metric.articlesFound += articlesFound;
    }
  }

  recordFailure(id: string, error: string): void {
    const metric = this.metrics.get(id);
    if (metric) {
      metric.failedCrawls++;
      metric.errors.push(error);
    }
  }

  recordProcessed(id: string): void {
    const metric = this.metrics.get(id);
    if (metric) {
      metric.articlesProcessed++;
    }
  }

  recordSaved(id: string): void {
    const metric = this.metrics.get(id);
    if (metric) {
      metric.articlesSaved++;
    }
  }

  endCrawl(id: string): CrawlMetrics | null {
    const metric = this.metrics.get(id);
    if (!metric) {
      return null;
    }

    metric.endTime = Date.now();
    metric.duration = metric.endTime - metric.startTime;
    metric.averageResponseTime = metric.duration / metric.totalUrls;

    logger.info('Crawl metrics', {
      id,
      duration: `${(metric.duration / 1000).toFixed(2)}s`,
      successRate: `${((metric.successfulCrawls / metric.totalUrls) * 100).toFixed(2)}%`,
      articlesFound: metric.articlesFound,
      articlesSaved: metric.articlesSaved,
    });

    return metric;
  }

  getMetrics(id: string): CrawlMetrics | null {
    return this.metrics.get(id) || null;
  }

  clear(id: string): void {
    this.metrics.delete(id);
  }
}

export default new MetricsCollector();
