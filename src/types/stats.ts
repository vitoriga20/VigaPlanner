export interface DailyStats {
  date: string
  completedTasks: number
  totalTasks: number
  pointsEarned: number
}

export interface StatsSummary {
  totalTasks: number
  completedToday: number
  streak: number
  totalLogs: number
}
