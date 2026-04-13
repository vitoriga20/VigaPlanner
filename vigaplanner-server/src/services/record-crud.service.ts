import type { RecordDocument } from '../models/Record';
import type { TaskDocument } from '../models/Task';
import { Record, Task } from '../models';

export class RecordCRUDService {
  async listRecords(userId: string, filters?: { taskId?: string; date?: string }) {
    const query: any = { userId };
    if (filters?.taskId) query.taskId = filters.taskId;
    if (filters?.date) query.date = filters.date;

    const records = await Record.find(query).sort({ date: -1, createdAt: -1 }).exec();
    return records.map((r) => this.serializeRecord(r));
  }

  async getRecordById(userId: string, recordId: string) {
    const record = await Record.findOne({ _id: recordId, userId }).exec();
    if (!record) {
      const err = new Error('Record not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'RECORD_NOT_FOUND';
      throw err;
    }
    return this.serializeRecord(record);
  }

  async getRecordsByTask(userId: string, taskId: string) {
    const task = await Task.findOne({ _id: taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }
    const records = await Record.find({ userId, taskId }).sort({ date: 1 }).exec();
    return records.map((r) => this.serializeRecord(r));
  }

  async getRecordsByDate(userId: string, date: string) {
    const records = await Record.find({ userId, date }).sort({ taskId: 1 }).exec();
    return records.map((r) => this.serializeRecord(r));
  }

  async createRecordInternal(options: {
    userId: string;
    task: TaskDocument;
    payload: any;
    points: number;
  }): Promise<RecordDocument> {
    try {
      const { userId, task, payload, points } = options;

      const record = await Record.create({
        userId,
        taskId: task.id,
        date: payload.date,
        points,
        dimensions: payload.dimensions,
        note: payload.note ?? '',
        conditionMet: task.completionType === 'hybrid' ? payload.conditionMet ?? false : undefined,
        completedAt: payload.completedAt ? new Date(payload.completedAt) : new Date()
      });

      return record;
    } catch (e: any) {
      if (e?.code === 11000) {
        const err = new Error('Record already exists for this date') as Error & {
          status?: number;
          code?: string;
        };
        err.status = 409;
        err.code = 'RECORD_ALREADY_EXISTS';
        throw err;
      }
      throw e;
    }
  }

  async saveRecord(record: RecordDocument): Promise<RecordDocument> {
    return record.save();
  }

  async deleteRecordById(recordId: string, userId: string): Promise<void> {
    await Record.deleteOne({ _id: recordId, userId }).exec();
  }

  async getRecordByIdRaw(userId: string, recordId: string): Promise<RecordDocument> {
    const record = await Record.findOne({ _id: recordId, userId }).exec();
    if (!record) {
      const err = new Error('Record not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'RECORD_NOT_FOUND';
      throw err;
    }
    return record;
  }

  async getRecordsByTaskId(userId: string, taskId: string): Promise<RecordDocument[]> {
    return Record.find({ userId, taskId }).exec();
  }

  async getRecordWithTask(userId: string, recordId: string) {
    const record = await Record.findOne({ _id: recordId, userId }).exec();
    if (!record) {
      const err = new Error('Record not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'RECORD_NOT_FOUND';
      throw err;
    }
    const task = await Task.findOne({ _id: record.taskId, userId }).exec();
    if (!task) {
      const err = new Error('Task not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'TASK_NOT_FOUND';
      throw err;
    }
    return { record, task };
  }

  serializeRecord(record: any) {
    return {
      id: record.id,
      taskId: record.taskId.toString(),
      date: record.date,
      points: record.points,
      dimensions: record.dimensions,
      note: record.note,
      conditionMet: record.conditionMet ?? undefined,
      completedAt: record.completedAt ? record.completedAt.toISOString() : undefined,
      createdAt: record.createdAt ? record.createdAt.toISOString() : undefined
    };
  }
}

export const recordCRUDService = new RecordCRUDService();
