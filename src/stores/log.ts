import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { TimeLog, LogEntry, UndoAction, ValidationResult } from '@/types'
import { getStorage, setStorage } from '@/utils/storage'
import { generateUUID } from '@/utils/uuid'
import { formatDate } from '@/utils/date'
import { migrateLog } from '@/utils/migration'

const MAX_UNDO = 10

export const useLogStore = defineStore('log', () => {
  const rawLogs = getStorage<Record<string, unknown>[]>('logs') || []
  const logs = ref<TimeLog[]>(rawLogs.map(migrateLog))

  const undoStack = ref<UndoAction[]>([])
  const canUndo = computed(() => undoStack.value.length > 0)

  const collapsedStates = ref<Record<string, boolean>>(
    getStorage<Record<string, boolean>>('logCollapsedStates') || {}
  )

  const logsByDate = computed(() => {
    const map = new Map<string, TimeLog>()
    logs.value.forEach(log => map.set(log.date, log))
    return map
  })

  function persistCollapsedStates() {
    setStorage('logCollapsedStates', collapsedStates.value)
  }

  function getCollapsedKey(logId: string, entryId: string): string {
    return `${logId}:${entryId}`
  }

  function getCollapsedState(logId: string, entryId: string): boolean {
    return collapsedStates.value[getCollapsedKey(logId, entryId)] ?? false
  }

  function setCollapsedState(logId: string, entryId: string, collapsed: boolean) {
    collapsedStates.value[getCollapsedKey(logId, entryId)] = collapsed
    persistCollapsedStates()
  }

  function pushUndoStack(action: UndoAction) {
    undoStack.value.push(action)
    if (undoStack.value.length > MAX_UNDO) {
      undoStack.value.shift()
    }
  }

  function getLogByDate(date: string): TimeLog | undefined {
    return logsByDate.value.get(date)
  }

  function createLog(date: string): TimeLog {
    const newLog: TimeLog = {
      id: generateUUID(),
      date,
      entries: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    logs.value.push(newLog)
    setStorage('logs', logs.value)
    return newLog
  }

  function addEntry(logId: string, entry: Omit<LogEntry, 'id'>) {
    const log = logs.value.find(l => l.id === logId)
    if (log) {
      const newEntry: LogEntry = { ...entry, id: generateUUID() }
      log.entries.push(newEntry)
      log.updatedAt = new Date().toISOString()
      setStorage('logs', logs.value)
      pushUndoStack({
        type: 'add_entry',
        entryId: newEntry.id,
        entry: newEntry
      })
      return newEntry
    }
    return undefined
  }

  function updateEntry(logId: string, entryId: string, updates: Partial<LogEntry>) {
    const log = logs.value.find(l => l.id === logId)
    if (log) {
      const index = log.entries.findIndex(e => e.id === entryId)
      if (index !== -1) {
        const oldEntry = { ...log.entries[index] }
        log.entries[index] = { ...log.entries[index], ...updates }
        log.updatedAt = new Date().toISOString()
        setStorage('logs', logs.value)
        return oldEntry
      }
    }
    return undefined
  }

  function deleteEntry(logId: string, entryId: string) {
    const log = logs.value.find(l => l.id === logId)
    if (log) {
      const deleted = log.entries.find(e => e.id === entryId)
      log.entries = log.entries.filter(e => e.id !== entryId)
      log.updatedAt = new Date().toISOString()
      setStorage('logs', logs.value)
      return deleted
    }
    return undefined
  }

  function getTodayLog(): TimeLog | undefined {
    return getLogByDate(formatDate(new Date()))
  }

  function updateLog(logId: string, updates: Partial<TimeLog>) {
    const log = logs.value.find(l => l.id === logId)
    if (log) {
      Object.assign(log, updates)
      log.updatedAt = new Date().toISOString()
      setStorage('logs', logs.value)
    }
  }

  function validateEntry(entry: Partial<LogEntry>): ValidationResult {
    if (entry.type === 'period' && entry.endTime && entry.startTime && entry.endTime < entry.startTime) {
      return { valid: false, error: '不支持跨天' }
    }
    if (entry.level !== undefined && (entry.level < 0 || entry.level > 2)) {
      return { valid: false, error: '层级错误' }
    }
    return { valid: true }
  }

  function undo(logId: string): boolean {
    if (undoStack.value.length === 0) return false

    const action = undoStack.value.pop()!
    const log = logs.value.find(l => l.id === logId)
    if (!log) return false

    switch (action.type) {
      case 'add_entry': {
        if (action.entryId) {
          log.entries = log.entries.filter(e => e.id !== action.entryId)
          updateParentStatus(log, action.parentId)
        }
        break
      }
      case 'create_period': {
        if (action.entryId) {
          log.entries = log.entries.filter(e => e.id !== action.entryId)
          updateParentStatus(log, action.parentId)
        }
        break
      }
      case 'delete': {
        if (action.entries) {
          log.entries.push(...action.entries)
        }
        break
      }
      case 'edit_time': {
        if (action.entryId && action.timeField && action.oldTime !== undefined) {
          const entry = log.entries.find(e => e.id === action.entryId)
          if (entry) {
            entry[action.timeField] = action.oldTime
          }
        }
        break
      }
      case 'edit_content': {
        if (action.entryId && action.oldContent !== undefined) {
          const entry = log.entries.find(e => e.id === action.entryId)
          if (entry) {
            entry.content = action.oldContent
          }
        }
        break
      }
    }

    log.updatedAt = new Date().toISOString()
    setStorage('logs', logs.value)
    return true
  }

  function updateParentStatus(log: TimeLog, parentId?: string) {
    if (!parentId) return
    const parent = log.entries.find(e => e.id === parentId)
    if (!parent) return
    const hasChildren = log.entries.some(e => e.parentId === parentId)
    if (!hasChildren) {
      parent.isPeriodStart = false
    }
  }

  function searchEntries(logId: string, query: string): string[] {
    if (!query.trim()) return []
    const log = logs.value.find(l => l.id === logId)
    if (!log) return []

    const lowerQuery = query.trim().toLowerCase()
    return log.entries
      .filter(entry => {
        if (entry.startTime.includes(lowerQuery)) return true
        if (entry.endTime?.includes(lowerQuery)) return true
        if (entry.content.toLowerCase().includes(lowerQuery)) return true
        return false
      })
      .map(e => e.id)
  }

  return {
    logs,
    undoStack,
    canUndo,
    collapsedStates,
    logsByDate,
    getLogByDate,
    createLog,
    addEntry,
    updateEntry,
    deleteEntry,
    getTodayLog,
    updateLog,
    validateEntry,
    undo,
    pushUndoStack,
    searchEntries,
    getCollapsedState,
    setCollapsedState,
    getCollapsedKey
  }
})
