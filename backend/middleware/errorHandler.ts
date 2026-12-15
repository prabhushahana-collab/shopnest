import type { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[ShopNest API Error]', err);
  if (res.headersSent) return;
  res.status(500).json({
    message: 'An unexpected server error occurred. Please try again.',
  });
}
