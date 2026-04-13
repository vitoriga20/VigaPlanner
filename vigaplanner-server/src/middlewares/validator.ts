import type { Context, Next } from 'koa';
import type Joi from 'joi';

export function validate(
  schema: Joi.ObjectSchema,
  property: 'body' | 'query' | 'params' = 'body'
): (ctx: Context, next: Next) => Promise<void> {
  return async (ctx, next) => {
    const value = (ctx as any)[property];
    const { error } = schema.validate(value, { abortEarly: false, allowUnknown: true });

    if (error) {
      const err = new Error('Validation failed') as Error & {
        status?: number;
        code?: string;
        details?: unknown;
      };
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      err.details = error.details.map((d) => d.message);
      throw err;
    }

    await next();
  };
}

