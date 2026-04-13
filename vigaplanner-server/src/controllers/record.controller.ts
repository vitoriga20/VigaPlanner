import type { Context } from 'koa';
import { recordService } from '../services/record.service';
import type { AuthState } from '../middlewares/auth';
import { success } from '../utils/response';

export class RecordController {
  async list(ctx: Context & { state: AuthState }): Promise<void> {
    const userId = ctx.state.user.id;
    const taskId = ctx.query.taskId as string | undefined;
    const date = ctx.query.date as string | undefined;
    const records = await recordService.listRecords(userId, { taskId, date });
    success(ctx, { records });
  }

  async getOne(ctx: Context & { state: AuthState }): Promise<void> {
    const record = await recordService.getRecordById(ctx.state.user.id, ctx.params.id);
    success(ctx, record);
  }

  async create(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await recordService.createRecord(ctx.state.user.id, ctx.request.body);
    success(ctx, result, '打卡成功');
  }

  async update(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await recordService.updateRecord(ctx.state.user.id, ctx.params.id, ctx.request.body);
    success(ctx, result, '记录更新成功');
  }

  async deleteOne(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await recordService.deleteRecord(ctx.state.user.id, ctx.params.id);
    success(ctx, result, '记录删除成功');
  }

  async byTask(ctx: Context & { state: AuthState }): Promise<void> {
    const records = await recordService.getRecordsByTask(ctx.state.user.id, ctx.params.taskId);
    success(ctx, { records });
  }

  async byDate(ctx: Context & { state: AuthState }): Promise<void> {
    const records = await recordService.getRecordsByDate(ctx.state.user.id, ctx.params.date);
    success(ctx, { records });
  }
}

export const recordController = new RecordController();

