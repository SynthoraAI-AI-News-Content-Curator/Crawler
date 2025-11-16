/**
 * Rate Limiting Utility
 * Prevents overwhelming external APIs and servers
 */

import logger from '../lib/logger';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private config: RateLimitConfig;

  constructor(config?: Partial<RateLimitConfig>) {
    this.config = {
      maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
      ...config,
    };
  }

  /**
   * Check if request is allowed
   */
  async checkLimit(key: string): Promise<boolean> {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Get existing requests for this key
    let timestamps = this.requests.get(key) || [];

    // Remove old requests outside the time window
    timestamps = timestamps.filter((time) => time > windowStart);

    // Check if limit is exceeded
    if (timestamps.length >= this.config.maxRequests) {
      logger.warn('Rate limit exceeded', {
        key,
        requests: timestamps.length,
        maxRequests: this.config.maxRequests,
      });
      return false;
    }

    // Add current request
    timestamps.push(now);
    this.requests.set(key, timestamps);

    return true;
  }

  /**
   * Wait until rate limit allows request
   */
  async waitForLimit(key: string): Promise<void> {
    while (!(await this.checkLimit(key))) {
      // Calculate wait time
      const timestamps = this.requests.get(key) || [];
      const oldestRequest = timestamps[0];
      const waitTime = this.config.windowMs - (Date.now() - oldestRequest);

      logger.info('Waiting for rate limit', {
        key,
        waitTimeMs: waitTime,
      });

      await new Promise((resolve) => setTimeout(resolve, Math.max(1000, waitTime)));
    }
  }

  /**
   * Get current request count for key
   */
  getCurrentCount(key: string): number {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    const timestamps = this.requests.get(key) || [];
    return timestamps.filter((time) => time > windowStart).length;
  }

  /**
   * Reset rate limit for key
   */
  reset(key: string): void {
    this.requests.delete(key);
  }

  /**
   * Clear all rate limits
   */
  clearAll(): void {
    this.requests.clear();
  }
}

export default new RateLimiter();
