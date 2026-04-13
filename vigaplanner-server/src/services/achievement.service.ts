import { Achievement, Log, Record, Task, User } from '../models';
import { formatDate } from '../utils/date';
import { getLevelByPoints } from './points.service';

const ACHIEVEMENT_TYPES = [
  { type: 'first_check', icon: 'sprout', name: '初次打卡', description: '完成第一次任务打卡' },
  { type: 'streak_7', icon: 'fire', name: '连续7天', description: '连续打卡7天' },
  { type: 'month_champion', icon: 'trophy', name: '月度冠军', description: '单月完成率100%' },
  { type: 'log_master', icon: 'log', name: '日志达人', description: '累计记录100条日志' },
  { type: 'points_100', icon: 'star', name: '百分达人', description: '累计获得100积分' }
] as const;

type AchievementType = (typeof ACHIEVEMENT_TYPES)[number];

function parseYMD(ymd: string): Date {
  return new Date(`${ymd}T00:00:00`);
}

function subtractDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function daysInMonth(year: number, monthIndex0: number): number {
  // monthIndex0: 0-11
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

async function getUserStreakDays(userId: string): Promise<number> {
  const rows = await Record.find({ userId }, { date: 1 }).exec();
  const dateSet = new Set(rows.map((r) => r.date));

  const todayStr = formatDate(new Date());
  if (!dateSet.has(todayStr)) return 0;

  let streak = 0;
  let cur = parseYMD(todayStr);
  while (true) {
    const curStr = formatDate(cur);
    if (!dateSet.has(curStr)) break;
    streak += 1;
    cur = subtractDays(cur, 1);
  }

  return streak;
}

async function getUserMonthCompletionRate(userId: string): Promise<number> {
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex0 = now.getMonth();

  const monthStart = new Date(year, monthIndex0, 1);
  const today = new Date(year, monthIndex0, now.getDate());

  const todayStr = formatDate(today);
  const startStr = formatDate(monthStart);

  // Since date is stored as YYYY-MM-DD string, lexical range works for same format
  const rows = await Record.find(
    { userId, date: { $gte: startStr, $lte: todayStr } },
    { date: 1 }
  ).exec();

  const dateSet = new Set(rows.map((r) => r.date));

  const totalDaysElapsed = Math.round((today.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  if (totalDaysElapsed <= 0) return 0;

  return dateSet.size / totalDaysElapsed;
}

export class AchievementService {
  listTypes() {
    return ACHIEVEMENT_TYPES.map((a) => ({ type: a.type, icon: a.icon, name: a.name, description: a.description }));
  }

  async listUserAchievements(userId: string) {
    const list = await Achievement.find({ userId }).sort({ earnedAt: -1 }).exec();
    return list;
  }

  async checkAndAwardAchievements(userId: string): Promise<void> {
    const [recordCount, user] = await Promise.all([
      Record.countDocuments({ userId }).exec(),
      User.findById(userId).exec()
    ]);

    if (!user) return;

    const streak7Days = (await getUserStreakDays(userId)) >= 7;
    const monthChampion = (await getUserMonthCompletionRate(userId)) >= 1;
    const points100 = (user.totalPoints ?? 0) >= 100;

    const logCount = await Log.countDocuments({ userId }).exec();
    const logMaster = logCount >= 100;

    const candidates: { type: AchievementType['type']; data: AchievementType }[] = [];

    if (recordCount >= 1) candidates.push({ type: 'first_check', data: ACHIEVEMENT_TYPES[0] });
    if (streak7Days) candidates.push({ type: 'streak_7', data: ACHIEVEMENT_TYPES[1] });
    if (monthChampion) candidates.push({ type: 'month_champion', data: ACHIEVEMENT_TYPES[2] });
    if (logMaster) candidates.push({ type: 'log_master', data: ACHIEVEMENT_TYPES[3] });
    if (points100) candidates.push({ type: 'points_100', data: ACHIEVEMENT_TYPES[4] });

    for (const c of candidates) {
      const existed = await Achievement.findOne({ userId, type: c.type }).exec();
      if (existed) continue;

      await Achievement.create({
        userId,
        type: c.data.type,
        name: c.data.name,
        description: c.data.description,
        icon: c.data.icon,
        earnedAt: new Date()
      });
    }
  }
}

export const achievementService = new AchievementService();

