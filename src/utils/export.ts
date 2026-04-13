import type { User, Task, CheckRecord, TimeLog, Achievement, AppSettings } from '@/types'
import { getStorage } from './storage'

export interface ExportData {
  user: User | null
  tasks: Task[]
  records: CheckRecord[]
  logs: TimeLog[]
  achievements: Achievement[]
  settings: AppSettings | null
  exportedAt: string
}

export function exportAllData(): void {
  const data: ExportData = {
    user: getStorage<User>('user'),
    tasks: getStorage<Task[]>('tasks') || [],
    records: getStorage<CheckRecord[]>('records') || [],
    logs: getStorage<TimeLog[]>('logs') || [],
    achievements: getStorage<Achievement[]>('achievements') || [],
    settings: getStorage<AppSettings>('settings'),
    exportedAt: new Date().toISOString()
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `vigaplanner-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}
