<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: string | string[]
  mode?: 'single' | 'multiple'
}>(), {
  modelValue: () => [],
  mode: 'single'
})

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
  select: [date: string]
}>()

const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)
const weekdays = ['日', '一', '二', '三', '四', '五', '六']

const internalSelectedDates = ref<string[]>([])

watch(() => [props.modelValue, props.mode], () => {
  if (props.mode === 'single') {
    internalSelectedDates.value = props.modelValue ? [props.modelValue as string] : []
  } else {
    internalSelectedDates.value = (props.modelValue as string[]) || []
  }
}, { immediate: true, deep: true })

const calendarDays = computed(() => {
  const days: Array<{ date: number; dateStr: string; otherMonth: boolean }> = []
  const firstDay = new Date(currentYear.value, currentMonth.value - 1, 1)
  const lastDay = new Date(currentYear.value, currentMonth.value, 0)
  const startDay = firstDay.getDay()
  
  const prevLastDay = new Date(currentYear.value, currentMonth.value - 1, 0).getDate()
  for (let i = startDay - 1; i >= 0; i--) {
    const d = new Date(currentYear.value, currentMonth.value - 2, prevLastDay - i)
    days.push({
      date: d.getDate(),
      dateStr: formatDateStr(d),
      otherMonth: true
    })
  }
  
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(currentYear.value, currentMonth.value - 1, i)
    days.push({
      date: i,
      dateStr: formatDateStr(d),
      otherMonth: false
    })
  }
  
  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(currentYear.value, currentMonth.value, i)
    days.push({
      date: i,
      dateStr: formatDateStr(d),
      otherMonth: true
    })
  }
  
  return days
})

function formatDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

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
  const today = new Date()
  currentYear.value = today.getFullYear()
  currentMonth.value = today.getMonth() + 1
  const todayStr = formatDateStr(today)
  
  if (!internalSelectedDates.value.includes(todayStr)) {
    internalSelectedDates.value = [...internalSelectedDates.value, todayStr].sort()
  }
  
  emit('update:modelValue', [...internalSelectedDates.value])
  emit('select', todayStr)
}

function isSelected(day: { dateStr: string }): boolean {
  return internalSelectedDates.value.includes(day.dateStr)
}

function isToday(day: { dateStr: string }): boolean {
  const today = formatDateStr(new Date())
  return day.dateStr === today
}

function handleDateClick(dateStr: string, otherMonth: boolean) {
  console.log('点击日期:', dateStr, 'otherMonth:', otherMonth)
  
  if (otherMonth) {
    console.log('跨月日期，忽略')
    return
  }

  console.log('当前选中:', internalSelectedDates.value)
  
  const idx = internalSelectedDates.value.indexOf(dateStr)
  if (idx >= 0) {
    internalSelectedDates.value = internalSelectedDates.value.filter((_, i) => i !== idx)
  } else {
    internalSelectedDates.value = [...internalSelectedDates.value, dateStr].sort()
  }
  console.log('多选模式后:', internalSelectedDates.value)
  emit('update:modelValue', [...internalSelectedDates.value])
  emit('select', dateStr)
}
</script>

<template>
  <div class="task-calendar">
    <div class="calendar-header">
      <button class="nav-btn" @click="prevMonth" aria-label="上个月">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <span class="current-month">{{ currentYear }}年 {{ String(currentMonth).padStart(2, '0') }}月</span>
      <button class="nav-btn" @click="nextMonth" aria-label="下个月">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
      <button class="today-btn" @click="goToToday">今天</button>
    </div>

    <div class="calendar-weekdays">
      <span v-for="day in weekdays" :key="day" class="weekday">{{ day }}</span>
    </div>

    <div class="calendar-days">
      <div
        v-for="(day, index) in calendarDays"
        :key="index"
        class="calendar-day"
        :class="{
          'other-month': day.otherMonth,
          'selected': isSelected(day),
          'today': isToday(day)
        }"
        @click="handleDateClick(day.dateStr, day.otherMonth)"
      >
        <span class="day-number">{{ day.date }}</span>
        <div v-if="isToday(day) && !isSelected(day)" class="today-indicator"></div>
      </div>
    </div>

    <div v-if="mode === 'multiple' && internalSelectedDates.length > 0" class="selected-info">
      已选 {{ internalSelectedDates.length }} 个日期
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.task-calendar {
  @include glass-card(0.7, 20px);
  padding: $spacing-lg;
  width: 100%;
  max-width: 380px;
  position: relative;
  z-index: 10;
}

.calendar-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-md;
  margin-bottom: $spacing-md;
  position: relative;
}

.nav-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: $border-radius-sm;
  background: rgba($sakura-light, 0.3);
  color: $sakura-dark;
  cursor: pointer;
  transition: $transition-fast;
  border: none;
  
  &:hover {
    background: rgba($sakura, 0.2);
    transform: scale(1.05);
  }
  
  &:active {
    transform: scale(0.95);
  }
}

.current-month {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  min-width: 120px;
  text-align: center;
}

.today-btn {
  position: absolute;
  right: 0;
  padding: 4px 12px;
  font-size: $font-size-xs;
  font-weight: 500;
  color: $sakura;
  background: rgba($sakura-light, 0.25);
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  border: none;
  
  &:hover {
    background: rgba($sakura, 0.15);
  }
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  margin-bottom: 8px;
}

.weekday {
  text-align: center;
  font-size: $font-size-sm;
  font-weight: 600;
  color: $gray-500;
  padding: 8px 0;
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
  border-radius: $border-radius-sm;
  cursor: pointer;
  user-select: none;
  transition: $transition-base;
  position: relative;
  z-index: 20;
  pointer-events: auto;
  
  &:hover:not(.other-month) {
    background: rgba($sakura-light, 0.3);
    transform: scale(1.08);
  }
  
  &.other-month {
    color: $gray-300;
    cursor: default;
    
    &:hover {
      background: none;
      transform: none;
    }
  }
  
  &.selected {
    background: linear-gradient(135deg, $sakura-light, $sakura);
    color: white;
    font-weight: 600;
    box-shadow: 0 3px 10px rgba($sakura, 0.35);
    
    &:hover {
      transform: scale(1.05);
      background: linear-gradient(135deg, $sakura-light, $sakura);
    }
  }
  
  &.today:not(.selected) .day-number {
    color: $sakura-dark;
    font-weight: 600;
  }
}

.day-number {
  font-size: $font-size-base;
  line-height: 1;
  z-index: 1;
  pointer-events: none;
}

.today-indicator {
  position: absolute;
  bottom: 4px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: $sakura;
}

.selected-info {
  margin-top: $spacing-md;
  padding-top: $spacing-md;
  border-top: 1px dashed rgba($sakura-light, 0.5);
  text-align: center;
  font-size: $font-size-sm;
  color: $gray-600;
}
</style>
