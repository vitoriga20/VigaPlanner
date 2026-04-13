<script setup lang="ts">
import { ref, computed } from 'vue'
import { useTaskStore } from '@/stores/task'
import { formatDate } from '@/utils/date'
import type { Task } from '@/types'
import AppIcon from '@/components/common/AppIcon.vue'

const taskStore = useTaskStore()

const currentWeekStart = ref(getWeekStart(new Date()))

function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function getWeekDates(): Date[] {
  const dates: Date[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(currentWeekStart.value)
    d.setDate(d.getDate() + i)
    dates.push(d)
  }
  return dates
}

const weekDates = computed(() => getWeekDates())

const weekTitle = computed(() => {
  const start = currentWeekStart.value
  const year = start.getFullYear()
  const month = start.getMonth() + 1
  
  const weekNum = getWeekNumber(start)
  
  if (month === weekDates.value[6].getMonth() + 1) {
    return `${year}年${month}月 第${weekNum}周`
  }
  return `${year}年${month}-${weekDates.value[6].getMonth() + 1}月 第${weekNum}周`
})

function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}

const todayStr = computed(() => formatDate(new Date(), 'YYYY-MM-DD'))

const dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

function formatDayDate(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function getDateString(date: Date): string {
  return formatDate(date, 'YYYY-MM-DD')
}

function isToday(date: Date): boolean {
  return getDateString(date) === todayStr.value
}

function getTasksForDate(dateStr: string): Task[] {
  return taskStore.tasks
    .filter(t => t.isActive && shouldShowTaskOnDate(t, dateStr))
    .sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
}

/** 与 taskStore.getTaskDates 一致（混合型按打卡 conditionMet 截断结束日） */
function shouldShowTaskOnDate(task: Task, dateStr: string): boolean {
  return taskStore.getTaskDates(task).includes(dateStr)
}

function prevWeek() {
  const d = new Date(currentWeekStart.value)
  d.setDate(d.getDate() - 7)
  currentWeekStart.value = d
}

function nextWeek() {
  const d = new Date(currentWeekStart.value)
  d.setDate(d.getDate() + 7)
  currentWeekStart.value = d
}

function goToToday() {
  currentWeekStart.value = getWeekStart(new Date())
}

const emit = defineEmits<{
  taskClick: [task: Task, date: string]
}>()

function handleTaskClick(task: Task, date: string) {
  emit('taskClick', task, date)
}

function isTaskCompletedOnDate(task: Task, dateStr: string): boolean {
  if (task.completionType === 'checkin') {
    return taskStore.isTaskFullyCompleted(task.id)
  }
  if (task.completionType === 'hybrid') {
    return taskStore.isTaskCompletedOnDate(task.id, dateStr)
  }
  return taskStore.isTaskCompletedOnDate(task.id, dateStr)
}

function getTodayEarnedPoints(task: Task, dateStr: string): number {
  const record = taskStore.getRecordByDate(task.id, dateStr)
  return record ? record.points : 0
}
</script>

<template>
  <div class="weekly-view">
    <div class="week-header">
      <div class="week-nav">
        <button class="nav-btn" @click="prevWeek">
          <AppIcon name="chevron-left" :size="20" />
        </button>
        <span class="week-title">{{ weekTitle }}</span>
        <button class="nav-btn" @click="nextWeek">
          <AppIcon name="chevron-right" :size="20" />
        </button>
      </div>
      <button class="today-btn" @click="goToToday">今天</button>
    </div>
    
    <div class="week-grid">
      <div class="grid-header">
        <div class="day-header" v-for="(date, index) in weekDates" :key="index">
          <div class="day-name">{{ dayNames[index] }}</div>
          <div class="day-date" :class="{ today: isToday(date) }">
            {{ formatDayDate(date) }}
          </div>
        </div>
      </div>
      
      <div class="grid-body">
        <div 
          class="day-column" 
          v-for="(date, index) in weekDates" 
          :key="index"
          :class="{ today: isToday(date) }"
        >
          <div class="day-tasks">
            <div
              v-for="task in getTasksForDate(getDateString(date))"
              :key="task.id"
              class="task-item"
              :class="{ completed: isTaskCompletedOnDate(task, getDateString(date)) }"
              @click="handleTaskClick(task, getDateString(date))"
            >
              <div class="task-title">{{ task.title }}</div>
              <div class="task-points">
                {{ getTodayEarnedPoints(task, getDateString(date)).toFixed(1) }}分
              </div>
            </div>
            <div v-if="getTasksForDate(getDateString(date)).length === 0" class="no-tasks">
              -
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.weekly-view {
  @include glass-card(0.6, 16px);
  padding: $spacing-lg;
}

.week-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-lg;
}

.week-nav {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  background: rgba($gray-200, 0.5);
  border-radius: $border-radius;
  cursor: pointer;
  color: $gray-600;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($gray-300, 0.6);
    color: $gray-800;
  }
}

.week-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  min-width: 180px;
  text-align: center;
}

.today-btn {
  padding: 8px 16px;
  font-size: $font-size-sm;
  font-weight: 500;
  color: $sakura-dark;
  background: rgba($sakura, 0.2);
  border: none;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($sakura, 0.3);
  }
}

.week-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: auto 1fr;
  background: rgba($gray-200, 0.3);
  border-radius: $border-radius;
  overflow: hidden;
}

.grid-header {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid;
  background: rgba($gray-100, 0.8);
}

.day-header {
  padding: $spacing-md;
  text-align: center;
  background: rgba($gray-100, 0.8);
}

.day-name {
  font-size: $font-size-sm;
  color: $gray-500;
  margin-bottom: $spacing-xs;
}

.day-date {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  
  &.today {
    color: $sakura-dark;
    background: rgba($sakura, 0.2);
    border-radius: 50%;
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

.grid-body {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid;
  min-height: 300px;
}

.day-column {
  background: rgba(white, 0.6);
  min-height: 200px;
  
  &.today {
    background: rgba($sakura-light, 0.3);
  }
}

.day-tasks {
  padding: $spacing-sm;
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  min-height: 200px;
}

.task-item {
  padding: $spacing-sm;
  background: rgba(white, 0.8);
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  border-left: 3px solid $sakura;
  width: 100%;
  max-width: 5.6em;
  box-sizing: border-box;
  
  &:hover {
    background: rgba(white, 1);
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
  
  &.completed {
    opacity: 0.6;
    border-left-color: $success;
    
    .task-title {
      text-decoration: line-through;
    }
  }
}

.task-title {
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-points {
  font-size: $font-size-xs;
  color: $gray-500;
  margin-top: 2px;
}

.no-tasks {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: $gray-300;
  font-size: $font-size-lg;
}

@media (max-width: 768px) {
  .week-grid {
    overflow-x: auto;
    grid-template-columns: repeat(7, minmax(85px, 1fr));
  }
  
  .grid-header,
  .grid-body {
    min-width: 600px;
  }
  
  .day-name {
    font-size: $font-size-xs;
  }
  
  .day-date {
    font-size: $font-size-base;
  }
  
  .task-title {
    font-size: $font-size-xs;
  }
}
</style>
