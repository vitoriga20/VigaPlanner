import type { Context, Next } from 'koa';
import { config } from '../config';

type Counter = {
  count: number;
  expiresAt: number;
};

const memoryStore = new Map<string, Counter>();

export async function rateLimiter(ctx: Context, next: Next): Promise<void> {
  const key = ctx.ip;
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  const max = config.rateLimit.max;

  const existing = memoryStore.get(key);

  if (!existing || existing.expiresAt < now) {
    memoryStore.set(key, { count: 1, expiresAt: now + windowMs });
    await next();
    return;
  }

  if (existing.count >= max) {
    ctx.status = 429;
    ctx.body = {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later.'
      }
    };
    return;
  }

  existing.count += 1;
  memoryStore.set(key, existing);

  await next();
}

