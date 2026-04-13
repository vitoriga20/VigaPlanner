import type { Context, Next } from 'koa';
import winston from 'winston';
import { config } from '../config';

export const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ level, message, timestamp }) => {
      return `${timestamp as string} [${level}] ${message as string}`;
    })
  ),
  transports: [new winston.transports.Console()]
});

export async function requestLogger(ctx: Context, next: Next): Promise<void> {
  const start = Date.now();
  try {
    await next();
  } finally {
    const ms = Date.now() - start;
    logger.info(`${ctx.method} ${ctx.url} ${ctx.status} - ${ms}ms`);
  }
}

