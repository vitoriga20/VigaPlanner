import { Task, Record } from '../models';
import { getTaskDates } from '../utils/date';

export class TaskQueryService {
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
    const query: any = { userId };

    if (filters.status === 'active') {
      query.isActive = true;
    } else if (filters.status === 'completed') {
      query.isActive = false;
    }

    if (filters.category) {
      query.categoryId = filters.category;
    }

    if (filters.startDate) {
      const sd = new Date(`${filters.startDate}T00:00:00`);
      query.endTime = { $gte: sd };
    }

    if (filters.endDate) {
      const ed = new Date(`${filters.endDate}T23:59:59`);
      query.startTime = { $lte: ed };
    }

    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 20)));
    const skip = (page - 1) * limit;

    const [total, tasks] = await Promise.all([
      Task.countDocuments(query).exec(),
      Task.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec()
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      tasks: tasks.map((t) => this.serializeTask(t)),
      pagination: { total, page, limit, totalPages }
    };
  }

  async getTaskById(userId: string, taskId: string) {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }
    return this.serializeTask(task);
  }

  async getTaskDates(userId: string, taskId: string) {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }

    const records = await Record.find({ userId, taskId }).exec();
    const dates = getTaskDates(task, records);
    return dates;
  }

  async getTasksByCategory(userId: string, categoryId: string) {
    const tasks = await Task.find({ userId, categoryId }).sort({ createdAt: -1 }).exec();
    return tasks.map((t) => this.serializeTask(t));
  }

  async getActiveTasks(userId: string) {
    const tasks = await Task.find({ userId, isActive: true }).sort({ endTime: 1 }).exec();
    return tasks.map((t) => this.serializeTask(t));
  }

  async getCompletedTasks(userId: string) {
    const tasks = await Task.find({ userId, isActive: false }).sort({ updatedAt: -1 }).exec();
    return tasks.map((t) => this.serializeTask(t));
  }

  async searchTasks(userId: string, keyword: string) {
    const tasks = await Task.find({
      userId,
      $or: [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } }
      ]
    })
      .sort({ createdAt: -1 })
      .exec();
    return tasks.map((t) => this.serializeTask(t));
  }

  private serializeTask(task: any) {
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

export const taskQueryService = new TaskQueryService();
