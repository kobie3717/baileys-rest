import type { Request, Response, NextFunction } from 'express';

/**
 * Express middleware to validate API key from X-API-Key header.
 */
export function createAuthMiddleware(apiKey: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const providedKey = req.headers['x-api-key'];

    if (!providedKey || providedKey !== apiKey) {
      res.status(401).json({
        error: 'Unauthorized',
        code: 'INVALID_API_KEY'
      });
      return;
    }

    next();
  };
}
