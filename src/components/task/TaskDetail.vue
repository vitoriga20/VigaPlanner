<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Task, CheckRecord } from '@/types'
import { useTaskStore } from '@/stores/task'
import { useUserStore } from '@/stores/user'
import { calculatePoints } from '@/utils/points'
import { formatDate } from '@/utils/date'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AnimeCard from '@/components/common/AnimeCard.vue'
import TaskCalendarMini from './TaskCalendarMini.vue'

const props = defineProps<{
  task: Task
  record?: CheckRecord
  initialDate?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const taskStore = useTaskStore()
const userStore = useUserStore()

const selectedDate = ref<string>(props.initialDate || formatDate(new Date(), 'YYYY-MM-DD'))

const dimensionScores = ref<Record<string, number>>({})
const note = ref('')
const conditionMet = ref(false)

function getRecordForDate(date: string): CheckRecord | undefined {
  return taskStore.getRecordByDate(props.task.id, date)
}

const currentRecord = computed(() => {
  return getRecordForDate(selectedDate.value)
})

const hasRecord = computed(() => !!currentRecord.value)

function initScores() {
  const rec = currentRecord.value
  if (rec) {
    rec.dimensions.forEach(ds => {
      dimensionScores.value[ds.id] = ds.score
    })
    note.value = rec.note || ''
    conditionMet.value = rec.conditionMet || false
  } else {
    props.task.evaluationDimensions.forEach(dim => {
      dimensionScores.value[dim.id] = 50
    })
    note.value = ''
    conditionMet.value = false
  }
}

watch(selectedDate, () => {
  initScores()
}, { immediate: true })

watch(conditionMet, (newValue, oldValue) => {
  if (props.task.completionType !== 'hybrid') return
  if (oldValue === undefined) return
  
  if (newValue && !oldValue) {
    if (!props.task.originalEndTime) {
      taskStore.updateTask(props.task.id, {
        originalEndTime: props.task.endTime,
        endTime: selectedDate.value
      })
    } else {
      taskStore.updateTask(props.task.id, {
        endTime: selectedDate.value
      })
    }
  } else if (!newValue && oldValue) {
    if (props.task.originalEndTime) {
      taskStore.updateTask(props.task.id, {
        endTime: props.task.originalEndTime
      })
    }
  }
})

const scores = computed(() => 
  props.task.evaluationDimensions.map(dim => ({
    id: dim.id,
    name: dim.name,
    score: dimensionScores.value[dim.id] ?? 50,
    weight: dim.weight
  }))
)

const totalDays = computed(() => taskDates.value.length)

const completedDays = computed(() => {
  const existing = completedDates.value.length
  if (currentRecord.value) {
    return existing
  }
  return existing + 1
})

const calculatedPoints = computed(() => 
  calculatePoints(props.task.totalPoints, props.task.evaluationDimensions, scores.value, {
    completionType: props.task.completionType,
    totalDays: totalDays.value,
    completedDays: completedDays.value,
    isConditionMet: props.task.completionType === 'hybrid' ? conditionMet.value : undefined
  })
)

const totalEarnedPoints = computed(() => {
  const baseEarned = taskStore.getTotalEarnedPoints(props.task.id)
  
  if (props.task.completionType === 'hybrid' && conditionMet.value) {
    const allRecords = taskStore.getTaskRecords(props.task.id)
    const filteredRecords = allRecords.filter(r => r.id !== currentRecord.value?.id)
    const finalDays = filteredRecords.length + 1
    const pointsPerDay = props.task.totalPoints / finalDays
    
    let recalculatedEarned = 0
    filteredRecords.forEach(r => {
      const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
      recalculatedEarned += pointsPerDay * scoreRatio
    })
    
    return recalculatedEarned
  }
  
  return baseEarned
})

const predictedTotalPoints = computed(() => 
  totalEarnedPoints.value + calculatedPoints.value.totalEarned
)

const isFutureDate = computed(() => {
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  return selectedDate.value > today
})

const taskDates = computed(() => {
  const dates: string[] = []
  const start = new Date(props.task.startTime)
  
  const endDate = props.task.originalEndTime || props.task.endTime
  const end = new Date(endDate || props.task.startTime)
  
  while (start <= end) {
    dates.push(formatDate(start, 'YYYY-MM-DD'))
    start.setDate(start.getDate() + 1)
  }
  
  if (props.task.completionType === 'hybrid') {
    const allRecords = taskStore.getTaskRecords(props.task.id)
    const conditionMetRecords = allRecords.filter(r => r.conditionMet)
    if (conditionMetRecords.length > 0) {
      const completionDate = conditionMetRecords.sort((a, b) => a.date.localeCompare(b.date))[0].date
      return dates.filter(d => d <= completionDate)
    }
  }
  
  return dates
})

const completedDates = computed(() => {
  return taskStore.getTaskRecords(props.task.id).map(r => r.date)
})

function handleSelectDate(date: string) {
  selectedDate.value = date
}

function handleUndoScore() {
  if (!currentRecord.value) return
  
  const oldPoints = currentRecord.value.points
  const wasConditionMet = currentRecord.value.conditionMet
  const recordId = currentRecord.value.id
  
  userStore.addPoints(-oldPoints)
  taskStore.deleteRecord(recordId)
  
  if (props.task.completionType === 'hybrid' && wasConditionMet) {
    const remainingRecords = taskStore.getTaskRecords(props.task.id)
    const hasOtherConditionMet = remainingRecords.some(r => r.conditionMet)
    
    if (!hasOtherConditionMet && props.task.originalEndTime) {
      taskStore.updateTask(props.task.id, {
        endTime: props.task.originalEndTime
      })
    }
    
    const totalDays = getOriginalTotalDays()
    const pointsPerDay = props.task.totalPoints / totalDays
    
    let totalOldPoints = 0
    let totalNewPoints = 0
    
    remainingRecords.forEach(r => {
      totalOldPoints += r.points
      const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
      const newPoints = pointsPerDay * scoreRatio
      taskStore.updateRecordPoints(r.id, newPoints)
      totalNewPoints += newPoints
    })
    
    userStore.addPoints(totalNewPoints - totalOldPoints)
  }
  
  emit('close')
}

function getOriginalTotalDays(): number {
  if (props.task.originalEndTime) {
    const dates: string[] = []
    const start = new Date(props.task.startTime)
    const end = new Date(props.task.originalEndTime)
    while (start <= end) {
      dates.push(formatDate(start, 'YYYY-MM-DD'))
      start.setDate(start.getDate() + 1)
    }
    return dates.length
  }
  return taskDates.value.length
}

function recalculateAllRecords(finalDays: number) {
  const allRecords = taskStore.getTaskRecords(props.task.id)
  const pointsPerDay = props.task.totalPoints / finalDays
  
  let totalOldPoints = 0
  let totalNewPoints = 0
  
  allRecords.forEach(r => {
    totalOldPoints += r.points
    const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
    const newPoints = pointsPerDay * scoreRatio
    taskStore.updateRecordPoints(r.id, newPoints)
    totalNewPoints += newPoints
  })
  
  userStore.addPoints(totalNewPoints - totalOldPoints)
}

function handleSave() {
  const totalDays = taskDates.value.length
  const completedDays = completedDates.value.length + (currentRecord.value ? 0 : 1)
  
  const result = calculatePoints(props.task.totalPoints, props.task.evaluationDimensions, scores.value, {
    completionType: props.task.completionType,
    totalDays,
    completedDays,
    isConditionMet: props.task.completionType === 'hybrid' ? conditionMet.value : undefined
  })
  
  if (props.task.completionType === 'hybrid') {
    const wasConditionMet = taskStore.getTaskRecords(props.task.id).some(r => r.conditionMet)
    
    if (conditionMet.value && !wasConditionMet) {
      if (!props.task.originalEndTime) {
        taskStore.updateTask(props.task.id, {
          originalEndTime: props.task.endTime,
          endTime: selectedDate.value
        })
      } else {
        taskStore.updateTask(props.task.id, {
          endTime: selectedDate.value
        })
      }
      
      const allRecords = taskStore.getTaskRecords(props.task.id)
      const finalDays = allRecords.length + (currentRecord.value ? 0 : 1)
      recalculateAllRecords(finalDays)
      
    } else if (!conditionMet.value && wasConditionMet) {
      if (props.task.originalEndTime) {
        taskStore.updateTask(props.task.id, {
          endTime: props.task.originalEndTime
        })
      }
      
      const originalDays = getOriginalTotalDays()
      recalculateAllRecords(originalDays)
    }
  }
  
  taskStore.addRecord({
    taskId: props.task.id,
    date: selectedDate.value,
    points: result.totalEarned,
    dimensions: scores.value,
    note: note.value,
    conditionMet: props.task.completionType === 'hybrid' ? conditionMet.value : undefined,
    completedAt: new Date().toISOString()
  })
  
  userStore.addPoints(result.totalEarned)
  emit('close')
}
</script>

<template>
  <div class="task-detail">
    <AnimeCard>
      <div class="detail-header">
        <h2 class="detail-title">{{ task.title }}</h2>
        <button class="close-btn" @click="emit('close')">×</button>
      </div>
      
      <div class="selected-date-bar">
        <span class="selected-date-label">选择日期：</span>
        <span class="selected-date-text">{{ selectedDate }}</span>
      </div>
      
      <div class="calendar-section">
        <TaskCalendarMini 
          :dates="taskDates" 
          :completed-dates="completedDates" 
          @select-date="handleSelectDate"
        />
      </div>
      
      <div v-if="hasRecord" class="completed-info">
        <div class="completed-badge">✓ 已完成</div>
        <div class="completed-points">
          获得积分：<span class="points-value">{{ currentRecord!.points.toFixed(1) }}</span> 分
        </div>
        <div class="completed-dimensions">
          <div v-for="ds in currentRecord!.dimensions" :key="ds.id" class="dim-result">
            <span class="dim-name">{{ ds.name }}</span>
            <span class="dim-score">{{ ds.score }}/100</span>
          </div>
        </div>
        <div v-if="currentRecord!.note" class="completed-note">
          <span class="note-label">心得：</span>
          {{ currentRecord!.note }}
        </div>
        <div v-if="task.completionType === 'hybrid'" class="condition-status">
          <span :class="['condition-badge', currentRecord!.conditionMet ? 'met' : 'not-met']">
            {{ currentRecord!.conditionMet ? '✓ 条件已达成' : '○ 条件未达成' }}
          </span>
        </div>
        <AnimeButton class="rescore-btn" @click="handleUndoScore">撤销评分</AnimeButton>
      </div>
      
      <template v-else>
        <div v-if="isFutureDate" class="future-date-warning">
          <div class="warning-icon">📅</div>
          <div class="warning-text">无法给未来日期打分</div>
          <div class="warning-hint">请选择今天或之前的日期进行评分</div>
        </div>
        
        <template v-else>
          <div class="detail-info">
          <div class="info-item">
            <span class="info-label">总积分</span>
            <span class="info-value">{{ task.totalPoints }}分</span>
          </div>
          <div class="info-item">
            <span class="info-label">已获积分</span>
            <span class="info-value">{{ totalEarnedPoints.toFixed(1) }}分</span>
          </div>
          <div class="info-item">
            <span class="info-label">本次可得</span>
            <span class="info-value">{{ calculatedPoints.totalEarned.toFixed(1) }}分</span>
          </div>
          <div class="info-item">
            <span class="info-label">预计总获得</span>
            <span class="info-value highlight">{{ predictedTotalPoints.toFixed(1) }}分</span>
          </div>
          <div class="info-item">
            <span class="info-label">完成方式</span>
            <span class="info-value">
              {{ task.completionType === 'continuous' ? '持续型' : task.completionType === 'checkin' ? '打卡型' : '混合型' }}
            </span>
          </div>
        </div>
        
        <div v-if="task.completionType === 'hybrid' && task.completionCondition" class="condition-section">
          <div class="condition-header">
            <span class="condition-label">完成条件</span>
            <label class="condition-check">
              <input v-model="conditionMet" type="checkbox" />
              <span class="check-text">{{ conditionMet ? '已达成' : '未达成' }}</span>
            </label>
          </div>
          <p class="condition-text">{{ task.completionCondition }}</p>
        </div>
        
        <div class="dimensions-section">
          <h3 class="section-title">评价维度</h3>
          <div class="dimensions-list">
            <div v-for="dim in task.evaluationDimensions" :key="dim.id" class="dimension-card">
              <div class="dim-header">
                <span class="dim-name">{{ dim.name }}</span>
                <span class="dim-weight">{{ (dim.weight * 100).toFixed(0) }}%</span>
              </div>
              <p class="dim-desc">{{ dim.description }}</p>
              <div class="score-slider">
                <input
                  v-model.number="dimensionScores[dim.id]"
                  type="range"
                  min="0"
                  max="100"
                  class="slider"
                />
                <input
                  v-model.number="dimensionScores[dim.id]"
                  type="number"
                  min="0"
                  max="100"
                  class="score-input"
                />
                <span class="score-label">/100</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="note-section">
          <h3 class="section-title">反思心得</h3>
          <textarea v-model="note" class="note-input" placeholder="记录你的心得..."></textarea>
        </div>
        
        <div class="detail-actions">
          <AnimeButton type="secondary" @click="emit('close')">取消</AnimeButton>
          <AnimeButton @click="handleSave">保存评分</AnimeButton>
        </div>
        </template>
      </template>
    </AnimeCard>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.task-detail {
  padding: $spacing-lg;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-md;
}

.detail-title {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.6);
  border: none;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  
  &:hover {
    background: rgba(255, 255, 255, 0.8);
  }
}

.selected-date-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-sm;
  padding: $spacing-sm;
  background: rgba($sakura-light, 0.15);
  border-radius: $border-radius-sm;
  margin-bottom: $spacing-md;
  border: 1px solid rgba($sakura, 0.3);
}

.selected-date-label {
  font-size: $font-size-sm;
  color: $gray-600;
}

.selected-date-text {
  font-size: $font-size-base;
  font-weight: 600;
  color: $sakura-dark;
}

.calendar-section {
  margin-bottom: $spacing-lg;
}

.completed-info {
  text-align: center;
  padding: $spacing-lg;
  background: rgba($matcha-light, 0.15);
  border-radius: $border-radius;
  border: 2px solid rgba($matcha, 0.3);
}

.completed-badge {
  display: inline-block;
  padding: $spacing-sm $spacing-lg;
  background: $matcha;
  color: white;
  border-radius: 20px;
  font-weight: 600;
  font-size: $font-size-lg;
  margin-bottom: $spacing-md;
}

.completed-points {
  font-size: $font-size-lg;
  color: $gray-700;
  margin-bottom: $spacing-md;
  
  .points-value {
    font-size: 24px;
    font-weight: 700;
    color: $matcha;
  }
}

.completed-dimensions {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-sm;
  justify-content: center;
  margin-bottom: $spacing-md;
}

.dim-result {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 16px;
  font-size: $font-size-sm;
  
  .dim-name {
    color: $gray-600;
  }
  
  .dim-score {
    font-weight: 600;
    color: $sakura-dark;
  }
}

.completed-note {
  font-size: $font-size-sm;
  color: $gray-600;
  text-align: left;
  background: rgba(255, 255, 255, 0.4);
  padding: $spacing-sm $spacing-md;
  border-radius: $border-radius-sm;
  margin-bottom: $spacing-md;
  
  .note-label {
    font-weight: 500;
    color: $gray-700;
  }
}

.condition-status {
  margin-bottom: $spacing-md;
}

.condition-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: $font-size-sm;
  font-weight: 500;
  
  &.met {
    background: rgba($matcha, 0.2);
    color: $matcha;
  }
  
  &.not-met {
    background: rgba($gray-300, 0.5);
    color: $gray-600;
  }
}

.rescore-btn {
  margin-top: $spacing-sm;
}

.detail-info {
  display: flex;
  gap: $spacing-xl;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border-radius: $border-radius;
  margin-bottom: $spacing-lg;
  flex-wrap: wrap;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.info-label {
  font-size: $font-size-sm;
  color: $gray-500;
}

.info-value {
  font-size: $font-size-lg;
  font-weight: 600;
  
  &.highlight {
    color: $sakura;
  }
}

.condition-section {
  padding: $spacing-md;
  background: rgba($sakura-light, 0.15);
  border-radius: $border-radius;
  margin-bottom: $spacing-lg;
  border: 1px solid rgba($sakura, 0.3);
}

.condition-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-sm;
}

.condition-label {
  font-weight: 600;
  color: $gray-700;
}

.condition-check {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  cursor: pointer;
  
  input {
    width: 18px;
    height: 18px;
    accent-color: $sakura;
  }
  
  .check-text {
    font-size: $font-size-sm;
    color: $gray-600;
  }
}

.condition-text {
  font-size: $font-size-base;
  color: $gray-700;
  margin: 0;
  padding: $spacing-sm;
  background: rgba(255, 255, 255, 0.5);
  border-radius: $border-radius-sm;
}

.section-title {
  font-size: $font-size-base;
  font-weight: 600;
  color: $gray-700;
  margin: 0 0 $spacing-md;
}

.dimension-card {
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border-radius: $border-radius;
  margin-bottom: $spacing-sm;
}

.dim-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: $spacing-xs;
}

.dim-name {
  font-weight: 500;
  color: $gray-700;
}

.dim-weight {
  font-size: $font-size-sm;
  color: $sakura;
}

.dim-desc {
  font-size: $font-size-sm;
  color: $gray-500;
  margin: 0 0 $spacing-sm;
}

.score-slider {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.slider {
  flex: 1;
  accent-color: $sakura;
}

.score-input {
  width: 60px;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba($sakura, 0.3);
  border-radius: $border-radius-sm;
  font-size: $font-size-sm;
  color: $gray-700;
  text-align: center;
  
  &:focus {
    outline: none;
    border-color: $sakura;
  }
}

.score-label {
  font-size: $font-size-sm;
  color: $gray-500;
}

.note-input {
  width: 100%;
  min-height: 100px;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: $border-radius;
  resize: vertical;
  
  &:focus {
    outline: none;
    border-color: $sakura;
  }
}

.detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-md;
  margin-top: $spacing-lg;
}

.future-date-warning {
  text-align: center;
  padding: $spacing-xl;
  background: rgba($gray-100, 0.5);
  border-radius: $border-radius;
  border: 2px dashed $gray-300;
}

.warning-icon {
  font-size: 48px;
  margin-bottom: $spacing-md;
}

.warning-text {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  margin-bottom: $spacing-sm;
}

.warning-hint {
  font-size: $font-size-sm;
  color: $gray-500;
}
</style>
