export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
}

export interface User {
  id: string
  username: string
  nickname: string
  avatar: string
  points: number
  totalPoints: number
  level: number
  settings?: UserSettings
  createdAt: string
  updatedAt?: string
  lastLoginAt?: string
}

export interface UserSettings {
  theme?: string
  language?: string
  notifications?: boolean
}

export interface LoginResponse {
  user: User
  token: string
  refreshToken: string
  expiresIn: string
}

export interface RefreshTokenResponse {
  token: string
  refreshToken: string
  expiresIn: string
}

export interface Task {
  id: string
  title: string
  description?: string
  category?: string
  totalPoints: number
  startTime: string
  endTime?: string
  repeatDates?: string[]
  completionType: 'continuous' | 'checkin' | 'hybrid'
  dimensions?: EvaluationDimension[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface EvaluationDimension {
  id: string
  name: string
  weight: number
  description?: string
}

export interface CheckRecord {
  id: string
  taskId: string
  date: string
  dimensions: DimensionScore[]
  points: number
  conditionMet?: boolean
  createdAt: string
}

export interface DimensionScore {
  dimensionId: string
  score: number
  weight: number
}

export interface TimeLog {
  id: string
  date: string
  entries: LogEntry[]
  createdAt: string
  updatedAt: string
}

export interface LogEntry {
  id: string
  content: string
  startTime: string
  endTime: string
  category?: string
  tags?: string[]
}

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  condition: string
  unlockedAt?: string
}
