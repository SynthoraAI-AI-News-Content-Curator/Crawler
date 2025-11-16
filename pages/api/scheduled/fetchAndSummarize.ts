import { NextApiRequest, NextApiResponse } from 'next';
import { fetchAndSummarize } from '../../../schedule/fetchAndSummarize';

/**
 * Vercel Cron Job Endpoint
 * Triggered by Vercel cron at scheduled times (6:00 AM UTC)
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Verify cron secret or authorization header for security
  const authHeader = req.headers.authorization;
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const result = await fetchAndSummarize();

    return res.status(200).json(result);
  } catch (error) {
    console.error('Cron job error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
}

// Increase timeout for Vercel serverless function
export const config = {
  maxDuration: 300, // 5 minutes
};
