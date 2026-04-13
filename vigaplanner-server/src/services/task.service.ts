/**
 * 任务服务（门面模式）
 * 
 * 职责：协调 CRUD 和查询两个子服务
 * 
 * @see docs/dimension-import-feature/design-v2.md - 评分维度导入设计
 * @see docs/optimization/2026-04-12/plan.md - 优化计划
 * 
 * 架构说明：
 * - TaskCRUDService: 负责任务的创建、更新、删除
 * - TaskQueryService: 负责任务的查询、搜索、分页
 */
import { Task, Record, User } from '../models';
import { getTaskDates } from '../utils/date';
import { taskCRUDService } from './task-crud.service';
import { taskQueryService } from './task-query.service';

export class TaskService {
  private crudService = taskCRUDService;
  private queryService = taskQueryService;

  async listTasks(
    userId: string,
    filters: {
      status?: 'active' | 'completed' | 'all';
      startDate?: string;
      endDate?: string;
      category?: string;
      page?: number;
      limit?: number;
    }
  ) {
    return this.queryService.listTasks(userId, filters);
  }

  async getTaskById(userId: string, taskId: string) {
    return this.queryService.getTaskById(userId, taskId);
  }

  async createTask(userId: string, payload: any) {
    const created = await this.crudService.createTask(userId, payload);
    return this.crudService.serializeTask(created);
  }

  async updateTask(userId: string, taskId: string, payload: any) {
    const task = await this.crudService.updateTask(userId, taskId, payload);
    return this.crudService.serializeTask(task);
  }

  async deleteTask(userId: string, taskId: string) {
    const result = await this.crudService.deleteTask(userId, taskId);
    const user = await User.findById(userId).exec();
    return {
      userPoints: {
        points: user?.points ?? 0,
        totalPoints: user?.totalPoints ?? 0,
        level: user?.level ?? 1
      },
      earnedPointsDeducted: result.earnedPointsDeducted
    };
  }

  async getTaskDates(userId: string, taskId: string) {
    const task = await this.crudService.getTaskByIdRaw(userId, taskId);
    const records = await Record.find({ userId, taskId }).exec();
    return getTaskDates(task, records);
  }

  async getActiveTasks(userId: string) {
    return this.queryService.getActiveTasks(userId);
  }

  async getCompletedTasks(userId: string) {
    return this.queryService.getCompletedTasks(userId);
  }

  async searchTasks(userId: string, keyword: string) {
    return this.queryService.searchTasks(userId, keyword);
  }
}

export const taskService = new TaskService();
