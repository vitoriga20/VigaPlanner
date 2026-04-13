import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useTaskStore } from './task'
import { useLogStore } from './log'
import { formatDate } from '@/utils/date'
import dayjs from 'dayjs'

export interface PointsTrendData {
  labels: string[]
  values: number[]
}

export const useStatsStore = defineStore('stats', () => {
  const taskStore = useTaskStore()
  const logStore = useLogStore()

  const todayCompletedRate = computed(() => {
    const today = formatDate(new Date(), 'YYYY-MM-DD')
    
    const todayTasks = taskStore.tasks.filter(t => {
      const taskDates = taskStore.getTaskDates(t)
      return taskDates.includes(today)
    })
    
    if (todayTasks.length === 0) return 0
    
    const completed = todayTasks.filter(t => {
      return taskStore.isTaskCompletedOnDate(t.id, today)
    }).length
    
    return Math.round((completed / todayTasks.length) * 100)
  })

  const totalTasks = computed(() => taskStore.tasks.length)
  const totalRecords = computed(() => taskStore.records.length)
  const totalLogs = computed(() => logStore.logs.length)

  const todayEarnedPoints = computed(() => {
    const today = formatDate(new Date(), 'YYYY-MM-DD')
    return taskStore.records
      .filter(r => r.date === today)
      .reduce((sum, r) => sum + (r.points ?? 0), 0)
  })

  const categoryDistribution = computed(() => {
    const distribution: Record<string, number> = {}
    taskStore.tasks.forEach(t => {
      distribution[t.category] = (distribution[t.category] || 0) + 1
    })
    return distribution
  })

  function getWeeklyPointsData(): PointsTrendData {
    const startOfWeek = dayjs().startOf('week')
    const labels: string[] = []
    const values: number[] = []

    for (let i = 0; i < 7; i++) {
      const date = startOfWeek.add(i, 'day')
      const dateStr = date.format('YYYY-MM-DD')
      const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      labels.push(dayNames[date.day()])

      const dayPoints = taskStore.records
        .filter(r => r.date === dateStr)
        .reduce((sum, r) => sum + (r.points ?? 0), 0)
      values.push(dayPoints)
    }

    return { labels, values }
  }

  function getMonthlyPointsData(): PointsTrendData {
    const startOfMonth = dayjs().startOf('month')
    const daysInMonth = dayjs().daysInMonth()
    const labels: string[] = []
    const values: number[] = []

    for (let i = 0; i < daysInMonth; i++) {
      const date = startOfMonth.add(i, 'day')
      const dateStr = date.format('YYYY-MM-DD')
      labels.push(`${i + 1}日`)

      const dayPoints = taskStore.records
        .filter(r => r.date === dateStr)
        .reduce((sum, r) => sum + (r.points ?? 0), 0)
      values.push(dayPoints)
    }

    return { labels, values }
  }

  function getYearlyPointsData(): PointsTrendData {
    const currentYear = dayjs().year()
    const labels: string[] = []
    const values: number[] = []
    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

    for (let i = 0; i < 12; i++) {
      const monthStr = `${currentYear}-${String(i + 1).padStart(2, '0')}`
      labels.push(monthNames[i])

      const monthPoints = taskStore.records
        .filter(r => r.date.startsWith(monthStr))
        .reduce((sum, r) => sum + (r.points ?? 0), 0)
      values.push(monthPoints)
    }

    return { labels, values }
  }

  function getPointsTrendData(type: 'week' | 'month' | 'year'): PointsTrendData {
    switch (type) {
      case 'week': return getWeeklyPointsData()
      case 'month': return getMonthlyPointsData()
      case 'year': return getYearlyPointsData()
    }
  }

  return {
    todayCompletedRate,
    totalTasks,
    totalRecords,
    totalLogs,
    todayEarnedPoints,
    categoryDistribution,
    getPointsTrendData
  }
})
