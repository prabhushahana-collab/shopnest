import crypto from 'node:crypto';
import { ORDER_STATUSES } from '../models/Order.ts';
import type { OrderStatus } from '../models/Order.ts';

export function asCleanString(value: unknown, maxLen = 500): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLen) return trimmed.slice(0, maxLen);
  return trimmed;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export function asPositiveInt(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 9999) return null;
  return num;
}

export function asNonNegativeNumber(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000) return null;
  return Math.round(num * 100) / 100;
}

export function asNonNegativeInt(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 100_000) return null;
  return num;
}

export function isValidImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^svg:(keyboard|speaker|ceramic|stand|weekender|generic)$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === 'string' &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

export function generateId(): string {
  return crypto.randomBytes(12).toString('hex');
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `SN-${year}-${suffix}`;
}
