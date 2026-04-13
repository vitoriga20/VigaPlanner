import type { Context } from 'koa';
import type { AuthState } from '../middlewares/auth';
import { syncService } from '../services/sync.service';
import { success } from '../utils/response';

export class SyncController {
  async download(ctx: Context & { state: AuthState }): Promise<void> {
    const body = ctx.request.body as any;
    const result = await syncService.download(ctx.state.user.id, body?.clientTimestamp);
    success(ctx, result);
  }

  async upload(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await syncService.upload(ctx.state.user.id, ctx.request.body);
    success(ctx, result);
  }

  async merge(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await syncService.merge(ctx.state.user.id, ctx.request.body);
    success(ctx, result);
  }
}

export const syncController = new SyncController();

