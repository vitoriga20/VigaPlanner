import type { Context } from 'koa';

export function success(ctx: Context, data: unknown, message?: string): void {
  ctx.body = {
    success: true,
    data,
    ...(message ? { message } : {})
  };
}

export function error(
  ctx: Context,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  ctx.status = status;
  ctx.body = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {})
    }
  };
}

