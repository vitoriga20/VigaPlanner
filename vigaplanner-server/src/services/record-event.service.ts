import { addLog } from './log.service';
import { achievementService } from './achievement.service';

export class RecordEventService {
  async logRecordCreated(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    const { userId, recordId, taskId, date } = options;
    await addLog({
      userId,
      action: 'RECORD_CREATED',
      entityType: 'Record',
      entityId: recordId,
      details: { taskId, date }
    });
  }

  async logRecordUpdated(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    const { userId, recordId, taskId, date } = options;
    await addLog({
      userId,
      action: 'RECORD_UPDATED',
      entityType: 'Record',
      entityId: recordId,
      details: { taskId, date }
    });
  }

  async logRecordDeleted(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    const { userId, recordId, taskId, date } = options;
    await addLog({
      userId,
      action: 'RECORD_DELETED',
      entityType: 'Record',
      entityId: recordId,
      details: { taskId, date }
    });
  }

  async checkAchievements(userId: string): Promise<void> {
    await achievementService.checkAndAwardAchievements(userId);
  }

  async handleRecordCreated(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    await this.logRecordCreated(options);
    await this.checkAchievements(options.userId);
  }

  async handleRecordUpdated(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    await this.logRecordUpdated(options);
    await this.checkAchievements(options.userId);
  }

  async handleRecordDeleted(options: {
    userId: string;
    recordId: string;
    taskId: string;
    date: string;
  }): Promise<void> {
    await this.logRecordDeleted(options);
    await this.checkAchievements(options.userId);
  }
}

export const recordEventService = new RecordEventService();
