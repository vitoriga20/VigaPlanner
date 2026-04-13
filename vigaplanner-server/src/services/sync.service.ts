import { Types } from 'mongoose';
import { Achievement, Record, Task, User } from '../models';
import { formatDate } from '../utils/date';
import { achievementService } from './achievement.service';
import { recomputeTaskPointsAndUpdateUser } from './points.service';

type Conflict = {
  type: 'RECORD_CONFLICT' | 'UNKNOWN';
  message: string;
  details?: unknown;
};

function getClientTaskId(t: any): string | undefined {
  return (t?._id ?? t?.id ?? t?.taskId) as string | undefined;
}

function getClientRecordTaskId(r: any): string | undefined {
  return (r?.taskId ?? r?.task_id ?? r?.taskID) as string | undefined;
}

function getRecordDate(r: any): string {
  // expect YYYY-MM-DD
  if (typeof r?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) return r.date;
  return formatDate(r?.date);
}

function serializeRecord(record: any) {
  return {
    id: record.id,
    taskId: record.taskId.toString(),
    date: record.date,
    points: record.points,
    dimensions: record.dimensions,
    note: record.note,
    conditionMet: record.conditionMet ?? undefined,
    completedAt: record.completedAt?.toISOString?.() ?? undefined,
    createdAt: record.createdAt?.toISOString?.() ?? undefined
  };
}

export class SyncService {
  async download(userId: string, clientTimestamp?: string) {
    const tasks = await Task.find({ userId }).exec();
    const records = await Record.find({ userId }).exec();
    const achievements = await Achievement.find({ userId }).exec();
    const user = await User.findById(userId).exec();

    return {
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        category: t.categoryId,
        timeType: t.timeType,
        startTime: t.startTime.toISOString(),
        endTime: t.endTime.toISOString(),
        originalEndTime: t.originalEndTime ? t.originalEndTime.toISOString() : undefined,
        repeatType: t.repeatType,
        repeatDates: t.repeatDates ?? [],
        totalPoints: t.totalPoints,
        evaluationDimensions: t.evaluationDimensions,
        completionType: t.completionType,
        completionCondition: t.completionCondition,
        isActive: t.isActive ?? true,
        createdAt: t.createdAt?.toISOString?.() ?? new Date().toISOString(),
        updatedAt: t.updatedAt?.toISOString?.() ?? new Date().toISOString()
      })),
      records: records.map((r) => serializeRecord(r)),
      achievements: achievements.map((a) => ({
        id: a.id,
        type: a.type,
        name: a.name,
        description: a.description,
        icon: a.icon,
        earnedAt: a.earnedAt?.toISOString?.() ?? undefined
      })),
      user: user
        ? {
            id: user.id,
            username: user.username,
            nickname: user.nickname,
            avatar: user.avatar,
            points: user.points ?? 0,
            totalPoints: user.totalPoints ?? 0,
            level: user.level ?? 1,
            settings: user.settings,
            createdAt: user.createdAt?.toISOString?.() ?? undefined,
            lastLoginAt: user.lastLoginAt?.toISOString?.() ?? undefined
          }
        : null,
      clientTimestamp: clientTimestamp ?? null,
      serverTimestamp: new Date().toISOString()
    };
  }

  async upload(userId: string, payload: any): Promise<{ uploaded: any; conflicts: Conflict[] }> {
    const tasksPayload: any[] = payload.tasks ?? [];
    const recordsPayload: any[] = payload.records ?? [];
    const achievementsPayload: any[] = payload.achievements ?? [];

    const conflicts: Conflict[] = [];

    // Replace strategy: delete all and recreate from client payload.
    await Promise.all([
      Task.deleteMany({ userId }).exec(),
      Record.deleteMany({ userId }).exec(),
      Achievement.deleteMany({ userId }).exec()
    ]);

    const clientTaskToServerId = new Map<string, Types.ObjectId>();

    // Upsert tasks first, build mapping for record.taskId
    const createdTasks: any[] = [];
    for (const t of tasksPayload) {
      const clientId = getClientTaskId(t);
      const categoryId = t?.categoryId ?? t?.category ?? 'default';

      const created = await Task.create({
        userId,
        title: t.title,
        description: t.description ?? '',
        categoryId,
        timeType: t.timeType ?? 'fullday',
        startTime: new Date(t.startTime),
        endTime: new Date(t.endTime),
        originalEndTime: t.originalEndTime ? new Date(t.originalEndTime) : undefined,
        repeatType: t.repeatType ?? (Array.isArray(t.repeatDates) && t.repeatDates.length > 1 ? 'custom' : 'none'),
        repeatDates: Array.isArray(t.repeatDates) ? t.repeatDates : [],
        totalPoints: t.totalPoints ?? 10,
        evaluationDimensions: t.evaluationDimensions ?? [],
        completionType: t.completionType ?? 'continuous',
        completionCondition: t.completionType === 'hybrid' ? t.completionCondition : undefined,
        isActive: t.isActive ?? true
      });

      createdTasks.push(created);
      if (clientId) clientTaskToServerId.set(clientId, created._id as Types.ObjectId);
    }

    // Reset user points before recomputing from recreated records
    await User.findByIdAndUpdate(userId, { points: 0, totalPoints: 0, level: 1 }).exec();

    // Create records with points=0 (will be recomputed)
    let recordCreatedCount = 0;
    for (const r of recordsPayload) {
      const clientTaskId = getClientRecordTaskId(r);
      const serverTaskId = clientTaskToServerId.get(clientTaskId ?? '') ?? undefined;
      if (!serverTaskId) {
        conflicts.push({
          type: 'UNKNOWN',
          message: 'Record skipped: task id mapping not found',
          details: { clientTaskId }
        });
        continue;
      }

      try {
        await Record.create({
          userId,
          taskId: serverTaskId,
          date: getRecordDate(r),
          points: 0,
          dimensions: r.dimensions ?? r.evaluationDimensions ?? [],
          note: r.note ?? '',
          conditionMet: r.conditionMet ?? undefined,
          completedAt: r.completedAt ? new Date(r.completedAt) : new Date()
        });
        recordCreatedCount += 1;
      } catch (e: any) {
        // duplicate due to unique index
        if (e?.code === 11000) {
          conflicts.push({
            type: 'RECORD_CONFLICT',
            message: 'Duplicate record for this task/date',
            details: { taskId: serverTaskId.toString(), date: getRecordDate(r) }
          });
          continue;
        }
        throw e;
      }
    }

    // Recompute points per created task
    const touchedTaskIds = createdTasks.map((t) => t._id.toString());
    for (const tId of touchedTaskIds) {
      await recomputeTaskPointsAndUpdateUser({
        userId,
        taskId: tId,
        oldTaskPointsSum: 0
      });
    }

    // Insert achievements from client payload (best-effort)
    let achievementCreatedCount = 0;
    for (const a of achievementsPayload) {
      const type = a.type;
      if (!type) continue;
      const existed = await Achievement.findOne({ userId, type }).exec();
      if (existed) continue;

      await Achievement.create({
        userId,
        type,
        name: a.name ?? type,
        description: a.description ?? '',
        icon: a.icon ?? '🏆',
        earnedAt: a.earnedAt ? new Date(a.earnedAt) : new Date()
      });
      achievementCreatedCount += 1;
    }

    // Let backend fill any missing achievement based on new data
    await achievementService.checkAndAwardAchievements(userId);

    return {
      uploaded: {
        tasks: createdTasks.length,
        records: recordCreatedCount,
        achievements: achievementCreatedCount
      },
      conflicts
    };
  }

  async merge(userId: string, payload: any): Promise<{ uploaded: any; conflicts: Conflict[] }> {
    // For now we keep the same replacement strategy as `upload`
    return this.upload(userId, payload);
  }
}

export const syncService = new SyncService();

