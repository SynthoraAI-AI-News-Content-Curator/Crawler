import { NextApiRequest, NextApiResponse } from 'next';
import Crawler from '../../utils/crawler';
import logger from '../../lib/logger';

/**
 * Manual crawl trigger endpoint
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { urls, config } = req.body;

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'URLs array is required' });
  }

  try {
    const crawler = new Crawler(config);
    const articles = await crawler.crawlMultiple(urls);
    const errors = crawler.getErrors();

    await crawler.close();

    return res.status(200).json({
      success: true,
      articlesFound: articles.length,
      articles,
      errors,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Manual crawl failed', { error });
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Crawl failed',
    });
  }
}

export const config = {
  maxDuration: 300,
};
