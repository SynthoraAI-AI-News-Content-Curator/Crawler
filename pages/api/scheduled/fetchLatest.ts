import { NextApiRequest, NextApiResponse } from 'next';
import { fetchLatestArticles } from '../../../scripts/fetchLatestArticles';

/**
 * Vercel Cron Job Endpoint for fetching latest articles
 * Triggered every 6 hours
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const authHeader = req.headers.authorization;
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const result = await fetchLatestArticles();
    return res.status(200).json(result);
  } catch (error) {
    console.error('Latest fetch error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
}

export const config = {
  maxDuration: 300,
};
