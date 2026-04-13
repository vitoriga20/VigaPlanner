import Koa from 'koa';
import bodyParser from 'koa-bodyparser';
import cors from 'koa2-cors';
import { config } from './config';
import { requestLogger } from './middlewares/logger';
import { errorHandler } from './middlewares/errorHandler';
import { rateLimiter } from './middlewares/rateLimiter';
import { apiRouter } from './routes';

export function createApp(): Koa {
  const app = new Koa();

  app.use(errorHandler);
  
  app.use(cors({
    origin: (ctx) => {
      const allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:3001',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
        'http://127.0.0.1:3001'
      ];
      const requestOrigin = ctx.request.header.origin;
      if (allowedOrigins.includes(requestOrigin || '')) {
        return requestOrigin;
      }
      return '*';
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    maxAge: 86400
  }));
  
  app.use(bodyParser());
  app.use(requestLogger);
  app.use(rateLimiter);

  app.use(apiRouter.routes());
  app.use(apiRouter.allowedMethods());

  app.use((ctx) => {
    if (ctx.status === 404 && !ctx.body) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found'
        }
      };
    }
  });

  if (config.nodeEnv !== 'test') {
    console.log(`[App] Environment: ${config.nodeEnv}`);
  }

  return app;
}
