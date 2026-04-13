<script setup lang="ts">
import { computed } from 'vue'
import type { Task, CheckRecord } from '@/types'
import { formatDate } from '@/utils/date'
import { useTaskStore } from '@/stores/task'

const props = defineProps<{
  task: Task
  record?: CheckRecord
  isPast?: boolean
  section?: 'past' | 'today' | 'tomorrow' | 'future' | 'completed'
}>()

const emit = defineEmits<{
  click: [task: Task, date: string]
  check: [task: Task]
  delete: [task: Task]
  contextmenu: [task: Task, position: { x: number, y: number }]
}>()

const taskStore = useTaskStore()

const todayStr = formatDate(new Date(), 'YYYY-MM-DD')

const dateDisplay = computed(() => {
  const taskDates = taskStore.getTaskDates(props.task)

  if (props.record) {
    if (props.task.completionType === 'continuous' || props.task.completionType === 'checkin') {
      const allRecords = taskStore.getTaskRecords(props.task.id)
      const dates = allRecords.map(r => r.date).sort()
      const first = formatDate(dates[0], 'M月D日')
      const last = formatDate(dates[dates.length - 1], 'M月D日')
      return first === last ? first : `${first}-${last}`
    }
    if (props.task.completionType === 'hybrid') {
      const first = formatDate(taskDates[0], 'M月D日')
      const last = formatDate(taskDates[taskDates.length - 1], 'M月D日')
      return first === last ? first : `${first}-${last}`
    }
  }

  const firstDate = taskDates[0]
  const lastDate = taskDates[taskDates.length - 1]

  if (props.section === 'past') {
    return formatDate(lastDate, 'M月D日')
  }

  if (props.section === 'today') {
    return '今天'
  }

  if (props.section === 'tomorrow') {
    const tomorrow = formatDate(new Date(Date.now() + 86400000), 'YYYY-MM-DD')
    const dayAfterTomorrow = formatDate(new Date(Date.now() + 172800000), 'YYYY-MM-DD')
    if (taskDates.includes(tomorrow)) {
      return formatDate(tomorrow, 'M月D日')
    }
    if (taskDates.includes(dayAfterTomorrow)) {
      return formatDate(dayAfterTomorrow, 'M月D日')
    }
    return formatDate(firstDate, 'M月D日')
  }

  if (props.section === 'future') {
    const dayAfterTomorrow = formatDate(new Date(Date.now() + 172800000), 'YYYY-MM-DD')
    const futureDate = taskDates.find(d => d > dayAfterTomorrow)
    return futureDate ? formatDate(futureDate, 'M月D日') : formatDate(firstDate, 'M月D日')
  }

  return formatDate(firstDate, 'M月D日')
})

const timeDisplay = computed(() => {
  if (props.task.timeType === 'fullday') {
    return ''
  } else if (props.task.timeType === 'period') {
    return `${formatDate(props.task.startTime, 'HH:mm')}-${formatDate(props.task.endTime, 'HH:mm')}`
  } else {
    return formatDate(props.task.startTime, 'HH:mm')
  }
})

const fullTimeDisplay = computed(() => {
  if (props.task.timeType === 'fullday') {
    return dateDisplay.value
  }
  return `${dateDisplay.value} ${timeDisplay.value}`
})

const pointsDisplay = computed(() => {
  const totalEarned = taskStore.getTotalEarnedPoints(props.task.id)
  return totalEarned.toFixed(1)
})

const isCompleted = computed(() => {
  if (props.section === 'completed') return true
  return !!props.record
})

const taskDates = computed(() => taskStore.getTaskDates(props.task))

const lastDate = computed(() => taskDates.value[taskDates.value.length - 1])

const isExpired = computed(() => {
  if (props.isPast !== undefined) return props.isPast
  if (isCompleted.value) return false
  return lastDate.value < todayStr
})

const expiredDays = computed(() => {
  if (!isExpired.value) return 0
  const last = new Date(lastDate.value)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  last.setHours(0, 0, 0, 0)
  return Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24))
})

const clickDate = computed(() => {
  if (props.section === 'past') {
    return lastDate.value
  }
  if (props.section === 'today') {
    return todayStr
  }
  if (props.section === 'tomorrow') {
    const tomorrow = formatDate(new Date(Date.now() + 86400000), 'YYYY-MM-DD')
    const dayAfterTomorrow = formatDate(new Date(Date.now() + 172800000), 'YYYY-MM-DD')
    if (taskDates.value.includes(tomorrow)) {
      return tomorrow
    }
    if (taskDates.value.includes(dayAfterTomorrow)) {
      return dayAfterTomorrow
    }
    return taskDates.value[0]
  }
  if (props.section === 'future') {
    const dayAfterTomorrow = formatDate(new Date(Date.now() + 172800000), 'YYYY-MM-DD')
    const futureDate = taskDates.value.find(d => d > dayAfterTomorrow)
    return futureDate || taskDates.value[0]
  }
  if (props.section === 'completed') {
    if (props.record) {
      return props.record.date
    }
    const allRecords = taskStore.getTaskRecords(props.task.id)
    if (allRecords.length > 0) {
      return allRecords[allRecords.length - 1].date
    }
    return lastDate.value
  }
  return todayStr
})

function handleContextMenu(e: MouseEvent) {
  e.preventDefault()
  emit('contextmenu', props.task, { x: e.clientX, y: e.clientY })
}
</script>

<template>
  <div 
    class="task-card"
    :class="{ 
      completed: isCompleted, 
      expired: isExpired && !isCompleted 
    }"
    @click="emit('click', task, clickDate)"
    @contextmenu.prevent="handleContextMenu"
  >
    <div class="task-main">
      <div class="task-checkbox" @click.stop="emit('check', task)">
        <span v-if="isCompleted" class="check-icon">✓</span>
      </div>
      <div class="task-info">
        <div class="title-row">
          <span class="task-title">{{ task.title }}</span>
          <span v-if="isExpired && !isCompleted" class="expired-badge">
            过期 {{ expiredDays }} 天
          </span>
        </div>
        <span class="task-time">{{ fullTimeDisplay }}</span>
      </div>
    </div>
    <div class="task-points">
      <span class="earned-points">{{ pointsDisplay }}分</span>
      <span class="total-points">/ {{ task.totalPoints }}分</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.task-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-base;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: $shadow;
    background: rgba(255, 255, 255, 0.65);
  }
  
  &.completed {
    opacity: 0.7;
    
    .task-title {
      text-decoration: line-through;
      color: $gray-500;
    }
  }
  
  &.expired {
    border-color: rgba($danger, 0.4);
    background: rgba($danger, 0.05);
    
    &:hover {
      background: rgba($danger, 0.1);
      border-color: rgba($danger, 0.6);
    }
    
    .task-title {
      color: $danger;
    }
    
    .task-time {
      color: rgba($danger, 0.7);
    }
    
    .task-checkbox {
      border-color: $danger;
    }
  }
}

.task-main {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.task-checkbox {
  width: 24px;
  height: 24px;
  border: 2px solid $sakura;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: $transition-fast;
  flex-shrink: 0;
  
  &:hover {
    background: rgba($sakura, 0.1);
  }
  
  .check-icon {
    color: $sakura;
    font-weight: bold;
  }
}

.task-info {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.title-row {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.task-title {
  font-weight: 500;
  color: $gray-800;
}

.expired-badge {
  font-size: $font-size-xs;
  color: white;
  background: $danger;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.task-time {
  font-size: $font-size-sm;
  color: $gray-500;
}

.task-points {
  display: flex;
  align-items: baseline;
  gap: $spacing-xs;
}

.earned-points {
  font-weight: 600;
  color: $sakura;
  font-size: $font-size-base;
}

.total-points {
  font-size: $font-size-sm;
  color: $gray-500;
}
</style>
