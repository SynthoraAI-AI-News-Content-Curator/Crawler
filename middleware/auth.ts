import { NextApiRequest, NextApiResponse } from 'next';
import logger from '../lib/logger';

/**
 * API Authentication Middleware
 */

export function withAuth(handler: Function) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const authHeader = req.headers.authorization;
      const apiKey = process.env.API_KEY;
      const cronSecret = process.env.CRON_SECRET;

      // Skip auth in development
      if (process.env.NODE_ENV === 'development') {
        return handler(req, res);
      }

      // Check for valid auth
      if (
        !authHeader ||
        (authHeader !== `Bearer ${apiKey}` && authHeader !== `Bearer ${cronSecret}`)
      ) {
        logger.warn('Unauthorized API access attempt', {
          ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
          path: req.url,
        });

        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Valid API key required',
        });
      }

      return handler(req, res);
    } catch (error) {
      logger.error('Auth middleware error', { error });
      return res.status(500).json({ error: 'Internal server error' });
    }
  };
}

/**
 * Rate Limiting Middleware
 */
export function withRateLimit(maxRequests: number = 100, windowMs: number = 60000) {
  const requests = new Map<string, number[]>();

  return (handler: Function) => {
    return async (req: NextApiRequest, res: NextApiResponse) => {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const windowStart = now - windowMs;

      // Get request timestamps
      let timestamps = requests.get(ip) || [];
      timestamps = timestamps.filter((time) => time > windowStart);

      // Check limit
      if (timestamps.length >= maxRequests) {
        logger.warn('Rate limit exceeded', { ip, requests: timestamps.length });
        return res.status(429).json({
          error: 'Too many requests',
          message: `Maximum ${maxRequests} requests per ${windowMs / 1000}s`,
        });
      }

      // Record request
      timestamps.push(now);
      requests.set(ip, timestamps);

      return handler(req, res);
    };
  };
}
