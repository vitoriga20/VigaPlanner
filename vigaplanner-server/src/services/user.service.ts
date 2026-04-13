import { Task, User, Record } from '../models';
import { getTaskDates, formatDate } from '../utils/date';
import { getProgressToNextLevel } from './points.service';

export class UserService {
  async getMe(userId: string) {
    const user = await User.findById(userId).exec();
    if (!user) {
      const err = new Error('User not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'USER_NOT_FOUND';
      throw err;
    }
    return user;
  }

  async updateProfile(userId: string, payload: { nickname?: string; avatar?: string }) {
    const updates: any = {};
    if (payload.nickname !== undefined) updates.nickname = payload.nickname;
    if (payload.avatar !== undefined) updates.avatar = payload.avatar;
    const user = await User.findByIdAndUpdate(userId, updates, { new: true }).exec();
    if (!user) {
      const err = new Error('User not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'USER_NOT_FOUND';
      throw err;
    }
    return user;
  }

  async updateSettings(
    userId: string,
    settings: {
      theme?: 'light' | 'dark' | 'auto';
      notifications?: boolean;
      language?: string;
      autoLogin?: boolean;
    }
  ) {
    const user = await User.findById(userId).exec();
    if (!user) {
      const err = new Error('User not found') as Error & { status?: number; code?: string };
      err.status = 404;
      err.code = 'USER_NOT_FOUND';
      throw err;
    }
    user.settings = {
      ...user.settings,
      ...settings
    };
    if (settings.autoLogin === false) {
      user.refreshToken = undefined;
    }
    await user.save();
    return user.settings;
  }

  async getStats(userId: string) {
    const [tasks, records, totalRecords, totalPointsEarnedAgg] = await Promise.all([
      Task.find({ userId }).exec(),
      Record.find({ userId }).exec(),
      Record.countDocuments({ userId }).exec(),
      Record.aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: '$points' } } }
      ])
    ]);

    const totalTasks = tasks.length;

    const recordsByTask = new Map<string, typeof records>();
    for (const r of records) {
      const key = r.taskId.toString();
      const arr = recordsByTask.get(key) ?? [];
      arr.push(r);
      recordsByTask.set(key, arr);
    }

    const completedTasks = tasks.reduce((sum, task) => {
      const taskId = task.id;
      const taskRecords = recordsByTask.get(taskId) ?? [];

      if (task.completionType === 'checkin') {
        return sum + (taskRecords.length > 0 ? 1 : 0);
      }

      if (task.completionType === 'hybrid') {
        return sum + (taskRecords.some((r) => r.conditionMet === true) ? 1 : 0);
      }

      // continuous: completed if all task dates have records
      const dates = getTaskDates(task, taskRecords);
      if (dates.length === 0) return sum;
      const hasAll = dates.every((d) => taskRecords.some((r) => r.date === d));
      return sum + (hasAll ? 1 : 0);
    }, 0);

    const totalPointsEarned = totalPointsEarnedAgg[0]?.total ?? 0;

    // streak: consecutive days with at least one record, ending today
    const uniqueDateSet = new Set(records.map((r) => r.date));
    const todayStr = formatDate(new Date());
    let streak = 0;
    if (uniqueDateSet.has(todayStr)) {
      const cur = new Date(`${todayStr}T00:00:00`);
      while (true) {
        const curStr = formatDate(cur);
        if (!uniqueDateSet.has(curStr)) break;
        streak += 1;
        cur.setDate(cur.getDate() - 1);
      }
    }

    const levelProgress = getProgressToNextLevel(totalPointsEarned);

    return {
      totalTasks,
      completedTasks,
      totalRecords,
      streak,
      totalPointsEarned,
      levelProgress
    };
  }
}

export const userService = new UserService();

