<script setup lang="ts">
import { ref, computed } from 'vue'
import { formatDate } from '@/utils/date'

interface Props {
  dates: string[]
  completedDates: string[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  selectDate: [date: string]
}>()

const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay()
}

const calendarDays = computed(() => {
  const days: Array<{
    date: number
    fullDate: string
    isOtherMonth: boolean
    isCompleted: boolean
    isInRange: boolean
  }> = []
  
  const daysInMonth = getDaysInMonth(currentYear.value, currentMonth.value)
  const firstDay = getFirstDayOfMonth(currentYear.value, currentMonth.value)
  
  const prevMonth = currentMonth.value === 1 ? 12 : currentMonth.value - 1
  const prevYear = currentMonth.value === 1 ? currentYear.value - 1 : currentYear.value
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth)
  
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i
    const fullDate = formatDate(new Date(prevYear, prevMonth - 1, day), 'YYYY-MM-DD')
    days.push({
      date: day,
      fullDate,
      isOtherMonth: true,
      isCompleted: props.completedDates.includes(fullDate),
      isInRange: props.dates.includes(fullDate)
    })
  }
  
  for (let i = 1; i <= daysInMonth; i++) {
    const fullDate = formatDate(new Date(currentYear.value, currentMonth.value - 1, i), 'YYYY-MM-DD')
    days.push({
      date: i,
      fullDate,
      isOtherMonth: false,
      isCompleted: props.completedDates.includes(fullDate),
      isInRange: props.dates.includes(fullDate)
    })
  }
  
  const nextMonth = currentMonth.value === 12 ? 1 : currentMonth.value + 1
  const nextYear = currentMonth.value === 12 ? currentYear.value + 1 : currentYear.value
  const remainingDays = 42 - days.length
  
  for (let i = 1; i <= remainingDays; i++) {
    const fullDate = formatDate(new Date(nextYear, nextMonth - 1, i), 'YYYY-MM-DD')
    days.push({
      date: i,
      fullDate,
      isOtherMonth: true,
      isCompleted: props.completedDates.includes(fullDate),
      isInRange: props.dates.includes(fullDate)
    })
  }
  
  return days
})

function prevMonth() {
  if (currentMonth.value === 1) {
    currentMonth.value = 12
    currentYear.value--
  } else {
    currentMonth.value--
  }
}

function nextMonth() {
  if (currentMonth.value === 12) {
    currentMonth.value = 1
    currentYear.value++
  } else {
    currentMonth.value++
  }
}

function goToToday() {
  const now = new Date()
  currentYear.value = now.getFullYear()
  currentMonth.value = now.getMonth() + 1
}

function handleDateClick(day: any) {
  if (day.isInRange && !day.isOtherMonth) {
    emit('selectDate', day.fullDate)
  }
}
</script>

<template>
  <div class="task-calendar-mini">
    <div class="calendar-header">
      <button class="nav-btn" @click="prevMonth" aria-label="上个月">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <span class="current-month">{{ currentYear }}年 {{ String(currentMonth).padStart(2, '0') }}月</span>
      <button class="nav-btn" @click="nextMonth" aria-label="下个月">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>
      <button class="today-btn" @click="goToToday">今天</button>
    </div>
    <div class="calendar-weekdays">
      <span v-for="(day, index) in weekdays" :key="index" class="weekday">{{ day }}</span>
    </div>
    <div class="calendar-days">
      <div
        v-for="(day, index) in calendarDays"
        :key="index"
        class="calendar-day"
        :class="{
          'other-month': day.isOtherMonth,
          'completed': day.isCompleted,
          'in-range': day.isInRange && !day.isOtherMonth && !day.isCompleted,
          'clickable': day.isInRange && !day.isOtherMonth
        }"
        @click="handleDateClick(day)"
      >
        <span class="day-number">{{ day.date }}</span>
        <span v-if="day.isCompleted" class="check-mark">✓</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.task-calendar-mini {
  @include glass-card(0.7, 16px);
  padding: $spacing-md;
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-md;
  gap: $spacing-sm;
}

.nav-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.5);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  color: $gray-600;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.8);
    color: $sakura-dark;
  }
}

.current-month {
  font-size: $font-size-base;
  font-weight: 600;
  color: $gray-700;
}

.today-btn {
  padding: 6px 12px;
  font-size: $font-size-sm;
  color: $sakura-dark;
  background: rgba($sakura, 0.1);
  border: none;
  border-radius: 16px;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($sakura, 0.2);
  }
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  margin-bottom: $spacing-xs;
}

.weekday {
  text-align: center;
  font-size: $font-size-xs;
  color: $gray-500;
  font-weight: 500;
}

.calendar-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.calendar-day {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  cursor: pointer;
  position: relative;
  gap: 2px;
}

.day-number {
  font-size: $font-size-sm;
  color: $gray-700;
}

.check-mark {
  font-size: 12px;
  color: $matcha;
  font-weight: bold;
}

.calendar-day.other-month {
  opacity: 0.3;
}

.calendar-day.completed {
  background: rgba($matcha-light, 0.2);
  border: 2px solid $matcha;
}

.calendar-day.in-range {
  background: rgba($sakura, 0.15);
  border: 2px solid $sakura;
}

.calendar-day.clickable {
  cursor: pointer;
  
  &:hover:not(.other-month) {
    background: rgba(255, 255, 255, 0.8);
    transform: scale(1.05);
  }
}

.calendar-day:hover:not(.completed):not(.other-month) {
  background: rgba(255, 255, 255, 0.6);
}
</style>
