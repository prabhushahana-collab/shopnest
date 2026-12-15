import type { NextFunction, Request, Response } from 'express';
import { verifyAuthToken } from '../utils/jwt.ts';
import { store } from '../repositories/store.ts';
import type { UserRecord } from '../models/User.ts';

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
}

export async function protect(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ message: 'Authentication token missing' });
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    const user = await store.findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ message: 'Account no longer exists' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired authentication token' });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ message: 'Administrator privileges required' });
    return;
  }
  next();
}
