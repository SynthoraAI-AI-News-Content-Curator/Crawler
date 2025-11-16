import { GoogleGenerativeAI } from '@google/generative-ai';
import pRetry from 'p-retry';
import logger from '../lib/logger';

const API_KEYS = [
  process.env.GOOGLE_AI_API_KEY,
  process.env.GOOGLE_AI_API_KEY1,
  process.env.GOOGLE_AI_API_KEY2,
  process.env.GOOGLE_AI_API_KEY3,
].filter(Boolean) as string[];

const AI_INSTRUCTIONS = process.env.AI_INSTRUCTIONS || 'Summarize the following article concisely and naturally';

let currentKeyIndex = 0;

export class ArticleSummarizer {
  private genAI: GoogleGenerativeAI | null = null;

  /**
   * Get Google AI instance with key rotation
   */
  private getGenAI(): GoogleGenerativeAI {
    if (API_KEYS.length === 0) {
      throw new Error('No Google AI API keys configured');
    }

    const apiKey = API_KEYS[currentKeyIndex];
    currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;

    return new GoogleGenerativeAI(apiKey);
  }

  /**
   * Summarize article content
   */
  async summarize(content: string, title?: string): Promise<string> {
    if (!content || content.trim().length === 0) {
      return '';
    }

    try {
      const summary = await pRetry(
        async () => {
          const genAI = this.getGenAI();
          const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

          const prompt = this.buildPrompt(content, title);
          const result = await model.generateContent(prompt);
          const response = await result.response;
          const text = response.text();

          if (!text || text.trim().length === 0) {
            throw new Error('Empty summary received');
          }

          return text.trim();
        },
        {
          retries: 3,
          onFailedAttempt: (error) => {
            logger.warn(`Summary retry attempt ${error.attemptNumber}`, {
              error: error.message,
            });
          },
        }
      );

      logger.info('Article summarized successfully', {
        contentLength: content.length,
        summaryLength: summary.length,
      });

      return summary;
    } catch (error) {
      logger.error('Failed to summarize article', { error });
      // Return truncated content as fallback
      return this.truncateContent(content);
    }
  }

  /**
   * Batch summarize multiple articles
   */
  async summarizeBatch(
    articles: Array<{ content: string; title?: string }>
  ): Promise<string[]> {
    const summaries: string[] = [];

    for (const article of articles) {
      try {
        const summary = await this.summarize(article.content, article.title);
        summaries.push(summary);

        // Rate limiting - wait 1 second between requests
        await this.sleep(1000);
      } catch (error) {
        logger.error('Failed to summarize article in batch', { error });
        summaries.push(this.truncateContent(article.content));
      }
    }

    return summaries;
  }

  /**
   * Extract key topics from content
   */
  async extractTopics(content: string): Promise<string[]> {
    if (!content || content.trim().length === 0) {
      return [];
    }

    try {
      const topics = await pRetry(
        async () => {
          const genAI = this.getGenAI();
          const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

          const prompt = `Extract 3-5 key topics or themes from the following text. Return only the topics as a comma-separated list:\n\n${content.slice(0, 2000)}`;
          const result = await model.generateContent(prompt);
          const response = await result.response;
          const text = response.text();

          return text
            .split(',')
            .map((t) => t.trim())
            .filter((t) => t.length > 0);
        },
        {
          retries: 2,
          onFailedAttempt: (error) => {
            logger.warn(`Topic extraction retry attempt ${error.attemptNumber}`, {
              error: error.message,
            });
          },
        }
      );

      return topics;
    } catch (error) {
      logger.error('Failed to extract topics', { error });
      return [];
    }
  }

  /**
   * Build summarization prompt
   */
  private buildPrompt(content: string, title?: string): string {
    const maxContentLength = 10000; // Limit content length to avoid token limits
    const truncatedContent = content.slice(0, maxContentLength);

    let prompt = AI_INSTRUCTIONS + '\n\n';

    if (title) {
      prompt += `Title: ${title}\n\n`;
    }

    prompt += `Content:\n${truncatedContent}\n\n`;
    prompt += 'Provide a concise summary (2-3 paragraphs, approximately 150-200 words):';

    return prompt;
  }

  /**
   * Fallback: truncate content to approximate summary length
   */
  private truncateContent(content: string, maxLength: number = 300): string {
    if (content.length <= maxLength) {
      return content;
    }

    const truncated = content.slice(0, maxLength);
    const lastPeriod = truncated.lastIndexOf('.');

    if (lastPeriod > maxLength * 0.7) {
      return truncated.slice(0, lastPeriod + 1);
    }

    return truncated + '...';
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default new ArticleSummarizer();
