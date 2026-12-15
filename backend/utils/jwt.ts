import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../models/User.ts';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
}

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export function signAuthToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '24h',
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  });
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    (decoded.role !== 'customer' && decoded.role !== 'admin')
  ) {
    throw new Error('Invalid token payload');
  }
  return { sub: decoded.sub, role: decoded.role };
}
