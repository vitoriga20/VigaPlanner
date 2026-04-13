import type { TaskDocument } from '../models/Task';
import type { RecordDocument } from '../models/Record';
import { Task, Record, User } from '../models';
import { getTaskDates } from '../utils/date';

type LevelInfo = {
  level: number;
  title: string;
  minPoints: number;
  maxPoints: number;
};

const MAX_LEVEL_POINTS = 800;

const LEVELS: LevelInfo[] = [
  { level: 1, title: '新手上路', minPoints: 0, maxPoints: 100 },
  { level: 2, title: '初露锋芒', minPoints: 100, maxPoints: 200 },
  { level: 3, title: '渐入佳境', minPoints: 200, maxPoints: 300 },
  { level: 4, title: '小有成就', minPoints: 300, maxPoints: 500 },
  { level: 5, title: '持之以恒', minPoints: 500, maxPoints: MAX_LEVEL_POINTS }
];

export function getLevelByPoints(totalPoints: number): LevelInfo {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalPoints >= LEVELS[i].minPoints) return LEVELS[i];
  }
  return LEVELS[0];
}

export function getPointsToNextLevel(totalPoints: number): number {
  const currentLevel = getLevelByPoints(totalPoints);
  if (currentLevel.maxPoints >= MAX_LEVEL_POINTS && totalPoints >= MAX_LEVEL_POINTS) return 0;
  return currentLevel.maxPoints - totalPoints;
}

export function getProgressToNextLevel(totalPoints: number): number {
  const currentLevel = getLevelByPoints(totalPoints);
  if (currentLevel.maxPoints >= MAX_LEVEL_POINTS && totalPoints >= MAX_LEVEL_POINTS) return 100;

  const pointsInLevel = totalPoints - currentLevel.minPoints;
  const pointsNeeded = currentLevel.maxPoints - currentLevel.minPoints;
  if (pointsNeeded <= 0) return 100;
  return Math.round((pointsInLevel / pointsNeeded) * 100);
}

function getScoreRatio(record: RecordDocument): number {
  // frontend: scoreRatio = dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
  return record.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0);
}

function computeRecordPoints(task: TaskDocument, record: RecordDocument, totalDays: number): number {
  if (task.completionType === 'checkin') {
    return task.totalPoints * getScoreRatio(record);
  }

  if (totalDays <= 0) return 0;
  const basePoints = task.totalPoints / totalDays;
  return basePoints * getScoreRatio(record);
}

export async function recomputeTaskPointsAndUpdateUser(options: {
  userId: string;
  taskId: string;
  oldTaskPointsSum?: number;
}): Promise<{ delta: number; newTaskPointsSum: number; totalDays: number }> {
  const { userId, taskId, oldTaskPointsSum } = options;

  const task = await Task.findOne({ _id: taskId, userId }).exec();
  if (!task) {
    const err = new Error('Task not found') as Error & { status?: number; code?: string };
    err.status = 404;
    err.code = 'TASK_NOT_FOUND';
    throw err;
  }

  const records = await Record.find({ userId, taskId }).exec();
  const oldSum =
    oldTaskPointsSum ?? records.reduce((sum, r) => sum + (Number.isFinite(r.points) ? r.points : 0), 0);

  const taskDates = getTaskDates(task, records);
  const totalDays = taskDates.length;

  const newTaskPointsSum = records.reduce((sum, r) => {
    return sum + computeRecordPoints(task, r, totalDays);
  }, 0);

  const delta = newTaskPointsSum - oldSum;

  // Persist record points
  for (const r of records) {
    r.points = computeRecordPoints(task, r, totalDays);
    await r.save();
  }

  // Update user points/level
  const user = await User.findById(userId).exec();
  if (!user) {
    const err = new Error('User not found') as Error & { status?: number; code?: string };
    err.status = 404;
    err.code = 'USER_NOT_FOUND';
    throw err;
  }

  user.points = (user.points ?? 0) + delta;
  user.totalPoints = (user.totalPoints ?? 0) + delta;
  user.level = getLevelByPoints(user.totalPoints).level;
  await user.save();

  return { delta, newTaskPointsSum, totalDays };
}

