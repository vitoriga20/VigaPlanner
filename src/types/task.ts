export interface EvaluationDimension {
  id: string
  name: string
  weight: number
  description: string
}

export interface DimensionScore {
  id: string
  name: string
  score: number
  weight: number
}

export type CompletionType = 'continuous' | 'checkin' | 'hybrid'

export interface TaskCategory {
  id: string
  name: string
  icon: string
  color: string
  isCustom?: boolean
}

export interface Task {
  id: string
  title: string
  description: string
  category: string
  timeType: 'point' | 'period' | 'fullday'
  startTime: string
  endTime: string
  originalEndTime?: string
  repeatType: 'daily' | 'custom' | 'none'
  repeatDates: string[]
  totalPoints: number
  evaluationDimensions: EvaluationDimension[]
  completionType: CompletionType
  completionCondition?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface DailyScore {
  date: string
  points: number
  dimensions: { id: string; name: string; score: number; weight: number }[]
  note?: string
}

export interface CheckRecord {
  id: string
  taskId: string
  date: string
  points: number
  dimensions: { id: string; name: string; score: number; weight: number }[]
  note?: string
  conditionMet?: boolean
  completedAt: string
  createdAt: string
}
