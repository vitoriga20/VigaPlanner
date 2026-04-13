import type { Context, Next } from 'koa';
import { verifyToken } from '../utils/jwt';
import jwt from 'jsonwebtoken';

export interface AuthState {
  user: {
    id: string;
    username: string;
    level: number;
  };
}

export async function authMiddleware(ctx: Context & { state: AuthState }, next: Next): Promise<void> {
  const header = ctx.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication token is missing'
      }
    };
    return;
  }

  const token = header.substring(7);

  try {
    const payload = verifyToken(token);
    ctx.state.user = {
      id: payload.sub,
      username: payload.username,
      level: payload.level
    };
    await next();
  } catch (error) {
    // 只处理JWT验证相关的错误
    if (error instanceof jwt.TokenExpiredError || 
        error instanceof jwt.JsonWebTokenError || 
        error instanceof jwt.NotBeforeError) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid or expired token'
        }
      };
      return;
    }
    
    // 其他错误（如业务逻辑错误）重新抛出
    throw error;
  }
}
