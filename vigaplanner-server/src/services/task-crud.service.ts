import type { TaskDocument } from '../models/Task';
import { Task, Record, User } from '../models';
import { getLevelByPoints } from './points.service';
import { addLog } from './log.service';

export class TaskCRUDService {
  async createTask(userId: string, payload: any): Promise<TaskDocument> {
    const categoryId = payload.categoryId ?? payload.category ?? 'default';
    const repeatDates = payload.repeatDates ?? [];

    const created = await Task.create({
      userId,
      title: payload.title,
      description: payload.description ?? '',
      categoryId,
      timeType: payload.timeType,
      startTime: new Date(payload.startTime),
      endTime: new Date(payload.endTime),
      originalEndTime: payload.originalEndTime ? new Date(payload.originalEndTime) : undefined,
      repeatType: payload.repeatType,
      repeatDates,
      totalPoints: payload.totalPoints,
      evaluationDimensions: payload.evaluationDimensions,
      completionType: payload.completionType,
      completionCondition: payload.completionType === 'hybrid' ? payload.completionCondition : undefined,
      isActive: payload.isActive ?? true
    });

    await addLog({
      userId,
      action: 'TASK_CREATED',
      entityType: 'Task',
      entityId: created.id,
      details: { title: created.title }
    });

    return created;
  }

  async updateTask(userId: string, taskId: string, payload: any): Promise<TaskDocument> {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }

    if (payload.title !== undefined) task.title = payload.title;
    if (payload.description !== undefined) task.description = payload.description;
    if (payload.categoryId !== undefined || payload.category !== undefined) {
      task.categoryId = payload.categoryId ?? payload.category ?? task.categoryId;
    }
    if (payload.timeType !== undefined) task.timeType = payload.timeType;
    if (payload.startTime !== undefined) task.startTime = new Date(payload.startTime);
    if (payload.endTime !== undefined) task.endTime = new Date(payload.endTime);
    if (payload.originalEndTime !== undefined) {
      task.originalEndTime = payload.originalEndTime ? new Date(payload.originalEndTime) : undefined;
    }
    if (payload.repeatType !== undefined) task.repeatType = payload.repeatType;
    if (payload.repeatDates !== undefined) task.repeatDates = payload.repeatDates;
    if (payload.totalPoints !== undefined) task.totalPoints = payload.totalPoints;
    if (payload.evaluationDimensions !== undefined) task.evaluationDimensions = payload.evaluationDimensions;
    if (payload.completionType !== undefined) {
      task.completionType = payload.completionType;
      if (payload.completionType !== 'hybrid') task.completionCondition = undefined;
    }
    if (payload.completionCondition !== undefined) task.completionCondition = payload.completionCondition;
    if (payload.isActive !== undefined) task.isActive = payload.isActive;

    await task.save();

    await addLog({
      userId,
      action: 'TASK_UPDATED',
      entityType: 'Task',
      entityId: task.id,
      details: { title: task.title }
    });

    return task;
  }

  async deleteTask(userId: string, taskId: string): Promise<{ earnedPointsDeducted: number }> {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }

    const records = await Record.find({ taskId, userId }).exec();
    const earnedPoints = records.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);

    await Promise.all([
      Task.deleteOne({ _id: taskId, userId }).exec(),
      Record.deleteMany({ taskId, userId }).exec()
    ]);

    if (earnedPoints > 0) {
      const user = await User.findById(userId).exec();
      if (user) {
        user.points = Math.max(0, (user.points ?? 0) - earnedPoints);
        user.totalPoints = Math.max(0, (user.totalPoints ?? 0) - earnedPoints);
        user.level = getLevelByPoints(user.totalPoints).level;
        await user.save();
      }
    }

    await addLog({
      userId,
      action: 'TASK_DELETED',
      entityType: 'Task',
      entityId: task.id,
      details: { taskId, earnedPointsDeducted: earnedPoints }
    });

    return { earnedPointsDeducted: earnedPoints };
  }

  async getTaskByIdRaw(userId: string, taskId: string): Promise<TaskDocument> {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }
    return task;
  }

  serializeTask(task: any) {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      category: task.categoryId,
      timeType: task.timeType,
      startTime: task.startTime.toISOString(),
      endTime: task.endTime.toISOString(),
      originalEndTime: task.originalEndTime ? task.originalEndTime.toISOString() : undefined,
      repeatType: task.repeatType,
      repeatDates: task.repeatDates ?? [],
      totalPoints: task.totalPoints,
      evaluationDimensions: task.evaluationDimensions,
      completionType: task.completionType,
      completionCondition: task.completionCondition,
      isActive: task.isActive ?? true,
      createdAt: task.createdAt ? task.createdAt.toISOString() : new Date().toISOString(),
      updatedAt: task.updatedAt ? task.updatedAt.toISOString() : new Date().toISOString()
    };
  }
}

export const taskCRUDService = new TaskCRUDService();
