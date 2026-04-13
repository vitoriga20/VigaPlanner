/**
 * 任务完成记录服务（门面模式）
 * 
 * 职责：协调 CRUD、积分计算、事件处理三个子服务
 * 
 * @see docs/task-completion-issue/problem-analysis-v6-final.md - 任务完成问题分析
 * @see docs/dimension-import-feature/design-v2.md - 评分维度导入设计
 * 
 * 架构说明：
 * - RecordCRUDService: 负责记录的增删改查
 * - RecordPointsService: 负责积分计算和用户积分更新
 * - RecordEventService: 负责日志记录和成就检查
 */
import type { RecordDocument } from '../models/Record';
import { Task } from '../models';
import { recordCRUDService } from './record-crud.service';
import { recordPointsService } from './record-points.service';
import { recordEventService } from './record-event.service';
import { recomputeTaskPointsAndUpdateUser } from './points.service';

export class RecordService {
  private crudService = recordCRUDService;
  private pointsService = recordPointsService;
  private eventService = recordEventService;

  async listRecords(userId: string, filters?: { taskId?: string; date?: string }) {
    return this.crudService.listRecords(userId, filters);
  }

  async getRecordById(userId: string, recordId: string) {
    return this.crudService.getRecordById(userId, recordId);
  }

  async getRecordsByTask(userId: string, taskId: string) {
    return this.crudService.getRecordsByTask(userId, taskId);
  }

  async getRecordsByDate(userId: string, date: string) {
    return this.crudService.getRecordsByDate(userId, date);
  }

  async createRecord(userId: string, payload: any) {
    const task = await Task.findOne({ _id: payload.taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }

    const existingRecords = await this.crudService.getRecordsByTaskId(userId, payload.taskId);
    const oldSum = existingRecords.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);

    const record = await this.crudService.createRecordInternal({
      userId,
      task,
      payload,
      points: 0
    });

    await recomputeTaskPointsAndUpdateUser({
      userId,
      taskId: task.id,
      oldTaskPointsSum: oldSum
    });

    await this.eventService.handleRecordCreated({
      userId,
      recordId: record.id,
      taskId: payload.taskId,
      date: payload.date
    });

    const updated = await this.crudService.getRecordById(userId, record.id);
    const userPoints = await this.pointsService.getUserPoints(userId);

    return {
      record: updated,
      userPoints
    };
  }

  async updateRecord(userId: string, recordId: string, payload: any) {
    const { record, task } = await this.crudService.getRecordWithTask(userId, recordId);

    const recordsForTask = await this.crudService.getRecordsByTaskId(userId, record.taskId.toString());
    const oldSum = recordsForTask.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);

    record.dimensions = payload.dimensions ?? record.dimensions;
    record.note = payload.note ?? record.note;

    if (task.completionType === 'hybrid') {
      record.conditionMet = payload.conditionMet ?? record.conditionMet;
    } else {
      record.conditionMet = undefined;
    }

    if (payload.taskId && payload.taskId !== record.taskId.toString()) {
      const err = new Error('Cannot change taskId') as Error & { status?: number; code?: string };
      err.status = 400;
      err.code = 'INVALID_TASK_ID';
      throw err;
    }

    if (payload.date !== undefined) record.date = payload.date;
    if (payload.completedAt !== undefined) record.completedAt = payload.completedAt ? new Date(payload.completedAt) : record.completedAt;

    record.points = record.points ?? 0;

    await this.crudService.saveRecord(record);

    await recomputeTaskPointsAndUpdateUser({
      userId,
      taskId: task.id,
      oldTaskPointsSum: oldSum
    });

    await this.eventService.handleRecordUpdated({
      userId,
      recordId: record.id,
      taskId: record.taskId.toString(),
      date: record.date
    });

    const userPoints = await this.pointsService.getUserPoints(userId);
    return {
      record: this.crudService.serializeRecord(record),
      userPoints
    };
  }

  async deleteRecord(userId: string, recordId: string) {
    const { record, task } = await this.crudService.getRecordWithTask(userId, recordId);

    const recordsForTask = await this.crudService.getRecordsByTaskId(userId, record.taskId.toString());
    const oldSum = recordsForTask.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);

    await this.crudService.deleteRecordById(recordId, userId);

    await recomputeTaskPointsAndUpdateUser({
      userId,
      taskId: task.id,
      oldTaskPointsSum: oldSum
    });

    await this.eventService.handleRecordDeleted({
      userId,
      recordId: record.id,
      taskId: record.taskId.toString(),
      date: record.date
    });

    const userPoints = await this.pointsService.getUserPoints(userId);
    return { userPoints };
  }
}

export const recordService = new RecordService();
