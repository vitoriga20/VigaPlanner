import type { Context, Next } from 'koa';
import { logger } from './logger';

interface AppError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
}

export async function errorHandler(ctx: Context, next: Next): Promise<void> {
  try {
    await next();
  } catch (err) {
    const error = err as AppError;

    const status = error.status ?? 500;
    const code = error.code ?? (status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_SERVER_ERROR');

    if (status >= 500) {
      logger.error(error.stack ?? error.message);
    } else {
      logger.warn(error.message);
    }

    ctx.status = status;
    ctx.body = {
      success: false,
      error: {
        code,
        message: error.message || 'Internal server error',
        details: error.details
      }
    };
  }
}

