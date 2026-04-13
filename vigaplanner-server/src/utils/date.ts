import type { TaskDocument } from '../models/Task';
import type { RecordDocument } from '../models/Record';

export function formatDate(date: Date | string): string {
  if (typeof date === 'string') {
    // already in YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  }

  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYMDToDate(ymd: string): Date {
  // local time midnight
  return new Date(`${ymd}T00:00:00`);
}

function getEarliestHybridConditionMetDate(records: RecordDocument[]): string | null {
  const met = records.filter((r) => r.conditionMet === true);
  if (met.length === 0) return null;
  met.sort((a, b) => a.date.localeCompare(b.date));
  return met[0].date;
}

export function getTaskDates(task: TaskDocument, records: RecordDocument[]): string[] {
  // Align with frontend `useTaskStore.getTaskDates()`
  if (task.repeatDates && task.repeatDates.length > 0) {
    if (task.completionType === 'hybrid') {
      const cd = getEarliestHybridConditionMetDate(records);
      if (cd) {
        return [...task.repeatDates].filter((d) => d <= cd).sort();
      }
    }
    return [...task.repeatDates].sort();
  }

  const dates: string[] = [];
  const start = new Date(task.startTime);
  let end = new Date(task.endTime || task.startTime);

  if (task.completionType === 'hybrid') {
    const completionDay = getEarliestHybridConditionMetDate(records);
    if (completionDay) {
      const endDayStr = formatDate(end);
      const effectiveEndStr = completionDay < endDayStr ? completionDay : endDayStr;
      end = new Date(`${effectiveEndStr}T12:00:00`);
    }
  }

  // include end (same spirit as frontend while-loop)
  const cur = new Date(start);
  while (cur <= end) {
    dates.push(formatDate(cur));
    cur.setDate(cur.getDate() + 1);
  }

  return dates;
}

