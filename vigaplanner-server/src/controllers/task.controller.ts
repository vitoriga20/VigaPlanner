import type { Context } from 'koa';
import { taskService } from '../services/task.service';
import type { AuthState } from '../middlewares/auth';
import { success } from '../utils/response';

export class TaskController {
  async list(ctx: Context & { state: AuthState }): Promise<void> {
    const userId = ctx.state.user.id;
    const status = ctx.query.status as any;
    const startDate = ctx.query.startDate as string | undefined;
    const endDate = ctx.query.endDate as string | undefined;
    const category = ctx.query.category as string | undefined;
    const page = ctx.query.page ? Number(ctx.query.page) : undefined;
    const limit = ctx.query.limit ? Number(ctx.query.limit) : undefined;

    const result = await taskService.listTasks(userId, { status, startDate, endDate, category, page, limit });
    success(ctx, result);
  }

  async getOne(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await taskService.getTaskById(ctx.state.user.id, ctx.params.id);
    success(ctx, result);
  }

  async create(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await taskService.createTask(ctx.state.user.id, ctx.request.body);
    success(ctx, result, '任务创建成功');
  }

  async update(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await taskService.updateTask(ctx.state.user.id, ctx.params.id, ctx.request.body);
    success(ctx, result, '任务更新成功');
  }

  async deleteOne(ctx: Context & { state: AuthState }): Promise<void> {
    const result = await taskService.deleteTask(ctx.state.user.id, ctx.params.id);
    success(ctx, result, '任务删除成功');
  }

  async getDates(ctx: Context & { state: AuthState }): Promise<void> {
    const dates = await taskService.getTaskDates(ctx.state.user.id, ctx.params.id);
    success(ctx, { dates });
  }
}

export const taskController = new TaskController();

