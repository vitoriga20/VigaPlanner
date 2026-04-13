import { Record, Task, User } from '../models';
import { getLevelByPoints } from './points.service';

export class RecordPointsService {
  async computeRecordPoints(options: {
    task: any;
    dimensions: any[];
    conditionMet?: boolean;
  }): Promise<number> {
    const { task, dimensions, conditionMet } = options;

    if (task.completionType === 'hybrid' && conditionMet) {
      return task.totalPoints;
    }

    if (!dimensions || dimensions.length === 0) {
      return 0;
    }

    const totalWeight = task.evaluationDimensions?.reduce((sum: number, d: any) => sum + (d.weight || 1), 0) || 1;
    const earnedPoints = dimensions.reduce((sum: number, d: any) => {
      const dimDef = task.evaluationDimensions?.find((td: any) => td.name === d.name);
      if (!dimDef) return sum;
      const weight = dimDef.weight || 1;
      const score = Math.min(100, Math.max(0, d.score || 0));
      return sum + (score / 100) * (task.totalPoints * (weight / totalWeight));
    }, 0);

    return Math.round(earnedPoints * 100) / 100;
  }

  async recomputeTaskPoints(options: {
    userId: string;
    taskId: string;
    oldTaskPointsSum: number;
  }): Promise<{ newPoints: number; pointsDelta: number }> {
    const { userId, taskId, oldTaskPointsSum } = options;

    const records = await Record.find({ userId, taskId }).exec();
    const newPoints = records.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);
    const pointsDelta = newPoints - oldTaskPointsSum;

    if (pointsDelta !== 0) {
      const user = await User.findById(userId).exec();
      if (user) {
        user.points = Math.max(0, (user.points ?? 0) + pointsDelta);
        user.totalPoints = Math.max(0, (user.totalPoints ?? 0) + pointsDelta);
        user.level = getLevelByPoints(user.totalPoints).level;
        await user.save();
      }
    }

    return { newPoints, pointsDelta };
  }

  async updateUserPoints(options: {
    userId: string;
    pointsDelta: number;
  }): Promise<{ points: number; totalPoints: number; level: number }> {
    const { userId, pointsDelta } = options;

    const user = await User.findById(userId).exec();
    if (!user) {
      throw new Error('User not found');
    }

    user.points = Math.max(0, (user.points ?? 0) + pointsDelta);
    user.totalPoints = Math.max(0, (user.totalPoints ?? 0) + pointsDelta);
    user.level = getLevelByPoints(user.totalPoints).level;
    await user.save();

    return {
      points: user.points,
      totalPoints: user.totalPoints,
      level: user.level
    };
  }

  async getUserPoints(userId: string): Promise<{ points: number; totalPoints: number; level: number }> {
    const user = await User.findById(userId).exec();
    return {
      points: user?.points ?? 0,
      totalPoints: user?.totalPoints ?? 0,
      level: user?.level ?? 1
    };
  }

  async getRecordsPointsSum(userId: string, taskId: string): Promise<number> {
    const records = await Record.find({ userId, taskId }).exec();
    return records.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);
  }
}

export const recordPointsService = new RecordPointsService();
