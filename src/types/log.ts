export interface LogEntry {
  id: string
  type: 'point' | 'period'
  startTime: string
  endTime: string
  content: string
  tags: string[]
  parentId?: string
  level: number
  isPeriodStart: boolean
  collapsed?: boolean
  createdAt: number
}

export interface TimeLog {
  id: string
  date: string
  entries: LogEntry[]
  createdAt: string
  updatedAt: string
}

export interface UndoAction {
  type: 'create_period' | 'delete' | 'edit_time' | 'edit_content' | 'add_entry'
  entryId?: string
  parentId?: string
  entries?: LogEntry[]
  timeField?: 'startTime' | 'endTime'
  oldTime?: string
  newTime?: string
  oldContent?: string
  newContent?: string
  entry?: LogEntry
}

export interface ValidationResult {
  valid: boolean
  error?: string
}
