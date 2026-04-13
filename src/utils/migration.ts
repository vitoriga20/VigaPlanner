import type { LogEntry, TimeLog } from '@/types'
import { generateUUID } from '@/utils/uuid'

export function migrateEntry(entry: Record<string, unknown>): LogEntry {
  return {
    id: (entry.id as string) ?? generateUUID(),
    type: (entry.type as 'point' | 'period') ?? 'point',
    startTime: (entry.startTime as string) ?? '',
    endTime: (entry.endTime as string) ?? '',
    content: (entry.content as string) ?? '',
    tags: (entry.tags as string[]) ?? [],
    parentId: (entry.parentId as string | undefined) ?? undefined,
    level: (entry.level as number) ?? 0,
    isPeriodStart: (entry.isPeriodStart as boolean) ?? false,
    collapsed: (entry.collapsed as boolean) ?? false,
    createdAt: (entry.createdAt as number) ?? Date.now()
  }
}

export function migrateLog(log: Record<string, unknown>): TimeLog {
  const rawEntries = (log.entries as Record<string, unknown>[]) ?? []
  return {
    id: (log.id as string) ?? generateUUID(),
    date: (log.date as string) ?? '',
    entries: rawEntries.map(migrateEntry),
    createdAt: (log.createdAt as string) ?? new Date().toISOString(),
    updatedAt: (log.updatedAt as string) ?? new Date().toISOString()
  }
}

export function migrateLogs(rawLogs: Record<string, unknown>[]): TimeLog[] {
  return rawLogs.map(migrateLog)
}
