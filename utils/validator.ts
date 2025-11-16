import { z } from 'zod';
import logger from '../lib/logger';

/**
 * Article validation schemas and utilities
 */

export const ArticleSchema = z.object({
  url: z.string().url('Invalid URL'),
  title: z.string().min(1, 'Title is required').max(500, 'Title too long'),
  content: z.string().optional(),
  summary: z.string().optional(),
  source: z.string().min(1, 'Source is required'),
  author: z.string().optional(),
  publishedAt: z.date().optional(),
  fetchedAt: z.date(),
  imageUrl: z.string().url().optional().or(z.literal('')),
  topics: z.array(z.string()).optional(),
  category: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const CrawlerConfigSchema = z.object({
  maxLinks: z.number().int().positive().max(1000).optional(),
  timeout: z.number().int().positive().max(120000).optional(),
  retryAttempts: z.number().int().min(0).max(10).optional(),
  concurrentLimit: z.number().int().positive().max(50).optional(),
  usePuppeteer: z.boolean().optional(),
  headless: z.boolean().optional(),
  userAgent: z.string().optional(),
});

export class ArticleValidator {
  /**
   * Validate article data
   */
  static validate(data: any): { valid: boolean; errors?: string[] } {
    try {
      ArticleSchema.parse(data);
      return { valid: true };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
        logger.warn('Article validation failed', { errors });
        return { valid: false, errors };
      }
      return { valid: false, errors: ['Unknown validation error'] };
    }
  }

  /**
   * Sanitize article data
   */
  static sanitize(data: any): any {
    return {
      ...data,
      title: this.sanitizeText(data.title),
      content: data.content ? this.sanitizeText(data.content) : undefined,
      summary: data.summary ? this.sanitizeText(data.summary) : undefined,
      author: data.author ? this.sanitizeText(data.author) : undefined,
    };
  }

  /**
   * Remove HTML tags and excessive whitespace
   */
  private static sanitizeText(text: string): string {
    return text
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Check article quality
   */
  static checkQuality(article: any): {
    score: number;
    issues: string[];
    acceptable: boolean;
  } {
    let score = 100;
    const issues: string[] = [];

    // Title checks
    if (!article.title || article.title.length < 10) {
      score -= 20;
      issues.push('Title too short');
    }

    // Content checks
    if (!article.content || article.content.length < 100) {
      score -= 30;
      issues.push('Content too short');
    }

    // URL checks
    try {
      new URL(article.url);
    } catch {
      score -= 25;
      issues.push('Invalid URL');
    }

    // Summary checks
    if (article.content && article.content.length > 100 && !article.summary) {
      score -= 15;
      issues.push('Missing summary for substantial content');
    }

    // Source checks
    if (!article.source) {
      score -= 10;
      issues.push('Missing source');
    }

    return {
      score,
      issues,
      acceptable: score >= 50, // Minimum quality threshold
    };
  }
}

export default ArticleValidator;
