import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Task, CheckRecord } from '@/types'
import { taskApi, recordApi } from '@/api'
import { formatDate } from '@/utils/date'
import { useAuthStore } from './auth'
import { useUserStore } from './user'

export const useTaskStore = defineStore('task', () => {
  const tasks = ref<Task[]>([])
  const records = ref<CheckRecord[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const activeTasks = computed(() => tasks.value.filter(t => t.isActive))

  async function fetchTasks() {
    const authStore = useAuthStore()
    if (!authStore.isLoggedIn) return

    isLoading.value = true
    error.value = null

    try {
      const response = await taskApi.getTasks()
      if (response.success && response.data) {
        // 后端返回的是 { tasks: [...], pagination: {...} }
        tasks.value = response.data.tasks || []
      }
    } catch (err: any) {
      console.error('获取任务失败:', err)
      error.value = err.response?.data?.message || '获取任务失败'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchRecords() {
    const authStore = useAuthStore()
    if (!authStore.isLoggedIn) return

    try {
      const response = await recordApi.getRecords()
      console.log('[TaskStore] fetchRecords response:', response)
      if (response.success && response.data) {
        // 后端返回的是 { records: [...] }
        records.value = response.data.records || []
        console.log('[TaskStore] records loaded:', records.value.length)
        console.log('[TaskStore] first record:', records.value[0])
      }
    } catch (err) {
      console.error('[TaskStore] fetchRecords error:', err)
    }
  }

  async function addTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task | null> {
    isLoading.value = true
    error.value = null

    try {
      const response = await taskApi.createTask(task)
      if (response.success && response.data) {
        const newTask = response.data
        tasks.value.push(newTask)
        return newTask
      }
      return null
    } catch (err: any) {
      console.error('创建任务失败:', err)
      error.value = err.response?.data?.message || '创建任务失败'
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function updateTask(id: string, updates: Partial<Task>): Promise<boolean> {
    isLoading.value = true
    error.value = null

    try {
      const response = await taskApi.updateTask(id, updates)
      if (response.success && response.data) {
        const index = tasks.value.findIndex(t => t.id === id)
        if (index !== -1) {
          tasks.value[index] = response.data
        }
        return true
      }
      return false
    } catch (err: any) {
      console.error('更新任务失败:', err)
      error.value = err.response?.data?.message || '更新任务失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function deleteTask(id: string): Promise<boolean> {
    isLoading.value = true
    error.value = null

    try {
      const response = await taskApi.deleteTask(id)
      if (response.success) {
        const userStore = useUserStore()
        const userPoints = response.data?.userPoints
        if (userPoints && userStore.user) {
          userStore.user.points = userPoints.points
          userStore.user.totalPoints = userPoints.totalPoints
          userStore.user.level = userPoints.level
        }

        tasks.value = tasks.value.filter(t => t.id !== id)
        records.value = records.value.filter(r => r.taskId !== id)
        return true
      }
      return false
    } catch (err: any) {
      console.error('[TaskStore] deleteTask error:', err.message, err.stack)
      error.value = err.response?.data?.message || '删除任务失败'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
    try {
      const response = await recordApi.createRecord(record)
      
      console.log('[TaskStore] addRecord response:', response)
      
      if (response.success && response.data) {
        // 后端返回的数据结构是 { record: {...}, userPoints: {...} }
        const newRecord = response.data.record
        
        console.log('[TaskStore] newRecord:', newRecord)
        console.log('[TaskStore] newRecord.taskId:', newRecord?.taskId)
        
        if (newRecord) {
          records.value.push(newRecord)
          
          console.log('[TaskStore] records count:', records.value.length)
          console.log('[TaskStore] last record taskId:', records.value[records.value.length - 1]?.taskId)
          
          return newRecord
        }
      }
      return null
    } catch (err: any) {
      console.error('[TaskStore] addRecord error:', err)
      return null
    }
  }

  async function deleteRecord(id: string): Promise<boolean> {
    try {
      const response = await recordApi.deleteRecord(id)
      if (response.success) {
        records.value = records.value.filter(r => r.id !== id)
        return true
      }
      return false
    } catch (err: any) {
      console.error('[TaskStore] deleteRecord error:', err)
      return false
    }
  }

  async function updateRecordPoints(id: string, points: number): Promise<boolean> {
    try {
      const response = await recordApi.updateRecord(id, { points })
      if (response.success && response.data) {
        // 后端返回的数据结构是 { record: {...}, userPoints: {...} }
        const updatedRecord = response.data.record
        const index = records.value.findIndex(r => r.id === id)
        if (index !== -1 && updatedRecord) {
          records.value[index] = updatedRecord
        }
        return true
      }
      return false
    } catch (err: any) {
      console.error('[TaskStore] updateRecordPoints error:', err)
      return false
    }
  }

  function getTaskRecords(taskId: string): CheckRecord[] {
    return records.value.filter(r => r.taskId === taskId)
  }

  function getRecordByDate(taskId: string, date: string): CheckRecord | undefined {
    return records.value.find(r => r.taskId === taskId && r.date === date)
  }

  function getTodayRecord(taskId: string): CheckRecord | undefined {
    const today = formatDate(new Date(), 'YYYY-MM-DD')
    return getRecordByDate(taskId, today)
  }

  function isTaskCompletedOnDate(taskId: string, date: string): boolean {
    return records.value.some(r => r.taskId === taskId && r.date === date)
  }

  function isTaskFullyCompleted(taskId: string): boolean {
    const task = tasks.value.find(t => t.id === taskId)
    if (!task) return false

    if (task.completionType === 'checkin') {
      return records.value.some(r => r.taskId === taskId)
    }

    if (task.completionType === 'hybrid') {
      return records.value.some(r => r.taskId === taskId && r.conditionMet === true)
    }

    return false
  }

  function getEarliestHybridConditionMetDate(taskId: string): string | null {
    const met = records.value.filter(r => r.taskId === taskId && r.conditionMet === true)
    if (met.length === 0) return null
    return met.sort((a, b) => a.date.localeCompare(b.date))[0].date
  }

  function getTaskDates(task: Task): string[] {
    if (task.repeatDates && task.repeatDates.length > 0) {
      if (task.completionType === 'hybrid') {
        const cd = getEarliestHybridConditionMetDate(task.id)
        if (cd) {
          return [...task.repeatDates].filter(d => d <= cd).sort()
        }
      }
      return [...task.repeatDates].sort()
    }

    const dates: string[] = []
    const start = new Date(task.startTime)
    let end = new Date(task.endTime || task.startTime)

    if (task.completionType === 'hybrid') {
      const completionDay = getEarliestHybridConditionMetDate(task.id)
      if (completionDay) {
        const endDayStr = formatDate(end, 'YYYY-MM-DD')
        const effectiveEndStr = completionDay < endDayStr ? completionDay : endDayStr
        end = new Date(`${effectiveEndStr}T12:00:00`)
      }
    }

    const cur = new Date(start)
    while (cur <= end) {
      dates.push(formatDate(cur, 'YYYY-MM-DD'))
      cur.setDate(cur.getDate() + 1)
    }

    return dates
  }

  function shouldShowTaskOnDate(task: Task, date: string): boolean {
    const taskDates = getTaskDates(task)
    if (!taskDates.includes(date)) return false

    if (task.completionType === 'continuous') {
      return !isTaskCompletedOnDate(task.id, date)
    }

    if (task.completionType === 'checkin') {
      return !isTaskFullyCompleted(task.id)
    }

    return true
  }

  function getTaskStatus(task: Task, date: string): 'pending' | 'completed' | 'expired' {
    const today = formatDate(new Date(), 'YYYY-MM-DD')
    const taskDates = getTaskDates(task)
    const lastDate = taskDates[taskDates.length - 1]

    if (task.completionType === 'continuous') {
      if (isTaskCompletedOnDate(task.id, date)) {
        return 'completed'
      }
      return date < today ? 'expired' : 'pending'
    }

    if (task.completionType === 'checkin') {
      if (isTaskFullyCompleted(task.id)) {
        return 'completed'
      }
      if (date > lastDate) {
        return 'expired'
      }
      return 'pending'
    }

    if (task.completionType === 'hybrid') {
      if (isTaskFullyCompleted(task.id)) {
        return 'completed'
      }
      if (isTaskCompletedOnDate(task.id, date)) {
        return 'completed'
      }
      return 'pending'
    }

    return 'pending'
  }

  function getTotalEarnedPoints(taskId: string): number {
    console.log('[TaskStore] getTotalEarnedPoints - taskId:', taskId)
    console.log('[TaskStore] getTotalEarnedPoints - records count:', records.value.length)
    
    const filtered = records.value.filter(r => {
      console.log(`[TaskStore] Record taskId=${r.taskId}, match=${r.taskId === taskId}`)
      return r.taskId === taskId
    })
    
    console.log('[TaskStore] Matched records:', filtered.length)
    
    const total = filtered.reduce((sum, r) => sum + r.points, 0)
    console.log('[TaskStore] Total points:', total)
    
    return total
  }

  function getTaskCompletionDate(taskId: string): string | null {
    const task = tasks.value.find(t => t.id === taskId)
    if (!task || task.completionType !== 'hybrid') return null
    return getEarliestHybridConditionMetDate(taskId)
  }

  return {
    tasks,
    records,
    activeTasks,
    isLoading,
    error,
    fetchTasks,
    fetchRecords,
    addTask,
    updateTask,
    deleteTask,
    addRecord,
    deleteRecord,
    updateRecordPoints,
    getTaskRecords,
    getRecordByDate,
    getTodayRecord,
    isTaskCompletedOnDate,
    isTaskFullyCompleted,
    getTaskDates,
    shouldShowTaskOnDate,
    getTaskStatus,
    getTotalEarnedPoints,
    getTaskCompletionDate
  }
})
