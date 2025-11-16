export interface Article {
  _id?: string;
  url: string;
  title: string;
  content?: string;
  summary?: string;
  source: string;
  fetchedAt: Date;
  publishedAt?: Date;
  author?: string;
  topics?: string[];
  imageUrl?: string;
  category?: string;
  metadata?: {
    wordCount?: number;
    readTime?: number;
    language?: string;
    [key: string]: any;
  };
}

export interface CrawlResult {
  success: boolean;
  articlesFound: number;
  articlesProcessed: number;
  articlesFailed: number;
  errors: CrawlError[];
  duration: number;
  timestamp: Date;
  articles: Article[];
}

export interface CrawlError {
  url: string;
  error: string;
  timestamp: Date;
  retryAttempt?: number;
}

export interface CrawlerConfig {
  maxLinks?: number;
  timeout?: number;
  retryAttempts?: number;
  concurrentLimit?: number;
  usePuppeteer?: boolean;
  headless?: boolean;
  userAgent?: string;
}

export interface NewsAPIResponse {
  status: string;
  totalResults: number;
  articles: NewsAPIArticle[];
}

export interface NewsAPIArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string;
}
