import type { ExportData } from './export'
import { setStorage } from './storage'

export async function importAllData(file: File): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data: ExportData = JSON.parse(e.target?.result as string)
        if (data.user) setStorage('user', data.user)
        if (data.tasks) setStorage('tasks', data.tasks)
        if (data.records) setStorage('records', data.records)
        if (data.logs) setStorage('logs', data.logs)
        if (data.achievements) setStorage('achievements', data.achievements)
        if (data.settings) setStorage('settings', data.settings)
        resolve(true)
      } catch {
        reject(new Error('Invalid backup file'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}
