import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../lib/mongodb';

/**
 * Health check endpoint
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    // Test database connection
    await connectDB();

    return res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'SynthoraAI Crawler',
      version: '2.0.0',
      mongodb: 'connected',
    });
  } catch (error) {
    return res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'SynthoraAI Crawler',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
