import axios from 'axios';
import { Article, NewsAPIResponse, NewsAPIArticle } from '../types/article';
import logger from '../lib/logger';

const NEWS_API_KEYS = [
  process.env.NEWS_API_KEY,
  process.env.NEWS_API_KEY1,
].filter(Boolean) as string[];

let currentKeyIndex = 0;

export class NewsAPIClient {
  private baseUrl = 'https://newsapi.org/v2';

  /**
   * Get current API key with rotation
   */
  private getApiKey(): string {
    if (NEWS_API_KEYS.length === 0) {
      throw new Error('No News API keys configured');
    }

    const key = NEWS_API_KEYS[currentKeyIndex];
    currentKeyIndex = (currentKeyIndex + 1) % NEWS_API_KEYS.length;
    return key;
  }

  /**
   * Fetch top headlines
   */
  async fetchTopHeadlines(
    country: string = 'us',
    category?: string,
    pageSize: number = 100
  ): Promise<Article[]> {
    try {
      const params: any = {
        country,
        pageSize,
        apiKey: this.getApiKey(),
      };

      if (category) {
        params.category = category;
      }

      const response = await axios.get<NewsAPIResponse>(`${this.baseUrl}/top-headlines`, {
        params,
        timeout: 30000,
      });

      if (response.data.status !== 'ok') {
        throw new Error(`NewsAPI error: ${response.data.status}`);
      }

      logger.info(`Fetched ${response.data.articles.length} headlines from NewsAPI`, {
        country,
        category,
        totalResults: response.data.totalResults,
      });

      return this.convertToArticles(response.data.articles);
    } catch (error) {
      logger.error('Failed to fetch NewsAPI headlines', { error });
      throw error;
    }
  }

  /**
   * Search for articles by keyword
   */
  async searchArticles(
    query: string,
    options: {
      from?: string;
      to?: string;
      language?: string;
      sortBy?: 'relevancy' | 'popularity' | 'publishedAt';
      pageSize?: number;
    } = {}
  ): Promise<Article[]> {
    try {
      const params = {
        q: query,
        apiKey: this.getApiKey(),
        language: options.language || 'en',
        sortBy: options.sortBy || 'publishedAt',
        pageSize: options.pageSize || 100,
        ...(options.from && { from: options.from }),
        ...(options.to && { to: options.to }),
      };

      const response = await axios.get<NewsAPIResponse>(`${this.baseUrl}/everything`, {
        params,
        timeout: 30000,
      });

      if (response.data.status !== 'ok') {
        throw new Error(`NewsAPI error: ${response.data.status}`);
      }

      logger.info(`Found ${response.data.articles.length} articles for query "${query}"`, {
        query,
        totalResults: response.data.totalResults,
      });

      return this.convertToArticles(response.data.articles);
    } catch (error) {
      logger.error('Failed to search NewsAPI articles', { error, query });
      throw error;
    }
  }

  /**
   * Fetch articles from specific sources
   */
  async fetchFromSources(sources: string[], pageSize: number = 100): Promise<Article[]> {
    try {
      const params = {
        sources: sources.join(','),
        pageSize,
        apiKey: this.getApiKey(),
      };

      const response = await axios.get<NewsAPIResponse>(`${this.baseUrl}/top-headlines`, {
        params,
        timeout: 30000,
      });

      if (response.data.status !== 'ok') {
        throw new Error(`NewsAPI error: ${response.data.status}`);
      }

      logger.info(`Fetched ${response.data.articles.length} articles from sources`, {
        sources,
        totalResults: response.data.totalResults,
      });

      return this.convertToArticles(response.data.articles);
    } catch (error) {
      logger.error('Failed to fetch from NewsAPI sources', { error, sources });
      throw error;
    }
  }

  /**
   * Convert NewsAPI articles to our Article format
   */
  private convertToArticles(newsArticles: NewsAPIArticle[]): Article[] {
    return newsArticles
      .filter((article) => article.url && article.title)
      .map((article) => ({
        url: article.url,
        title: article.title,
        content: article.content || article.description || '',
        summary: article.description || '',
        source: article.source.name,
        author: article.author || undefined,
        publishedAt: article.publishedAt ? new Date(article.publishedAt) : undefined,
        fetchedAt: new Date(),
        imageUrl: article.urlToImage || undefined,
        metadata: {
          sourceId: article.source.id,
          crawlMethod: 'newsapi',
        },
      }));
  }

  /**
   * Fetch government-related news
   */
  async fetchGovernmentNews(pageSize: number = 100): Promise<Article[]> {
    const queries = [
      'government policy',
      'federal government',
      'state government',
      'congress',
      'white house',
      'legislation',
    ];

    const allArticles: Article[] = [];

    for (const query of queries) {
      try {
        const articles = await this.searchArticles(query, {
          pageSize: Math.floor(pageSize / queries.length),
          sortBy: 'publishedAt',
        });
        allArticles.push(...articles);
      } catch (error) {
        logger.error(`Failed to fetch articles for query: ${query}`, { error });
      }
    }

    return allArticles;
  }
}

export default new NewsAPIClient();
