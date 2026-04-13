<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import type { Task, EvaluationDimension, CompletionType, TaskCategory } from '@/types'
import { generateUUID } from '@/utils/uuid'
import { formatDate } from '@/utils/date'
import dayjs from 'dayjs'
import TaskCalendar from './TaskCalendar.vue'
import CategoryModal from './CategoryModal.vue'
import DimensionConfig from './DimensionConfig.vue'
import AnimeButton from '@/components/common/AnimeButton.vue'
import { useTaskStore } from '@/stores/task'

const props = defineProps<{
  task?: Task
}>()

const emit = defineEmits<{
  submit: [task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>]
  cancel: []
}>()

const form = reactive({
  title: props.task?.title || '',
  description: props.task?.description || '',
  category: props.task?.category || 'cat-input',
  selectedDates: [] as string[],
  totalPoints: props.task?.totalPoints || 10,
  completionType: props.task?.completionType || ('continuous' as CompletionType),
  completionCondition: props.task?.completionCondition || ''
})

const evaluationDimensions = ref<EvaluationDimension[]>(
  props.task?.evaluationDimensions || [
    { id: generateUUID(), name: '完成度', weight: 1, description: '任务完成程度' }
  ]
)

const showCategoryModal = ref(false)
const showDatePicker = ref(false)

const defaultCategories: TaskCategory[] = [
  { id: 'cat-input', name: '知识输入', icon: 'book', color: '#3c70a6' },
  { id: 'cat-self', name: '自我管理', icon: 'user-check', color: '#9b59b6' },
  { id: 'cat-health', name: '健康维持', icon: 'heart', color: '#e74c3c' },
  { id: 'cat-output', name: '产出创造', icon: 'star', color: '#f39c12' },
  { id: 'cat-life', name: '生活杂项', icon: 'coffee', color: '#1abc9c' }
]

const customCategories = ref<TaskCategory[]>([])

const allCategories = computed(() => [...defaultCategories, ...customCategories.value])

const taskStore = useTaskStore()

const titleError = ref('')

function validateTitle() {
  if (!form.title.trim()) {
    titleError.value = '请输入任务名称'
    return false
  }
  titleError.value = ''
  return true
}

const totalWeight = computed(() =>
  evaluationDimensions.value.reduce((sum, d) => sum + d.weight, 0)
)
const isWeightValid = computed(() => Math.abs(totalWeight.value - 1) < 0.01)

const canSubmit = computed(() =>
  form.title.trim().length > 0 &&
  isWeightValid.value &&
  form.selectedDates.length > 0 &&
  (form.completionType !== 'hybrid' || form.completionCondition.trim().length > 0)
)

function handleCategoryAdd(category: TaskCategory) {
  customCategories.value.push(category)
  form.category = category.id
  showCategoryModal.value = false
}

function handleDateSelect(date: string) {
  console.log('TaskCreateForm handleDateSelect:', date)
}

function handleCalendarUpdate(val: string | string[]) {
  form.selectedDates = Array.isArray(val) ? [...val].sort() : [val].sort()
}

type QuickSelectType = 'everyday' | 'thisWeek' | 'nextWeek' | 'ebbinghaus' | null
const activeQuickSelect = ref<QuickSelectType>(null)

function selectEveryday() {
  const dates: string[] = []
  const today = dayjs()
  for (let i = 0; i < 90; i++) {
    dates.push(today.add(i, 'day').format('YYYY-MM-DD'))
  }
  form.selectedDates = dates
  activeQuickSelect.value = 'everyday'
}

function selectThisWeek() {
  const today = dayjs()
  const dayOfWeek = today.day()
  const saturday = today.add(6 - dayOfWeek, 'day')
  const dates: string[] = []
  for (let d = today; d.isBefore(saturday) || d.isSame(saturday, 'day'); d = d.add(1, 'day')) {
    dates.push(d.format('YYYY-MM-DD'))
  }
  form.selectedDates = dates
  activeQuickSelect.value = 'thisWeek'
}

function selectNextWeek() {
  const today = dayjs()
  const nextSunday = today.add(1, 'week').startOf('week')
  const nextSaturday = today.add(1, 'week').endOf('week')
  const dates: string[] = []
  for (let d = nextSunday; d.isBefore(nextSaturday) || d.isSame(nextSaturday, 'day'); d = d.add(1, 'day')) {
    dates.push(d.format('YYYY-MM-DD'))
  }
  form.selectedDates = dates
  activeQuickSelect.value = 'nextWeek'
}

function selectEbbinghaus() {
  const intervals = [0, 1, 2, 4, 7, 15]
  const today = dayjs()
  const dates: string[] = []
  const maxDays = 180

  for (const interval of intervals) {
    dates.push(today.add(interval, 'day').format('YYYY-MM-DD'))
  }

  let current = 15
  while (current + 15 <= maxDays) {
    current += 15
    dates.push(today.add(current, 'day').format('YYYY-MM-DD'))
  }

  form.selectedDates = dates.sort()
  activeQuickSelect.value = 'ebbinghaus'
}

const quickSelectOptions = [
  { key: 'everyday' as QuickSelectType, label: '每天', icon: '🔁', desc: '连续90天' },
  { key: 'thisWeek' as QuickSelectType, label: '本周', icon: '📌', desc: '今天至周六' },
  { key: 'nextWeek' as QuickSelectType, label: '下周', icon: '🗓️', desc: '下周日至周六' },
  { key: 'ebbinghaus' as QuickSelectType, label: '艾宾浩斯', icon: '🧠', desc: '1-2-4-7-15复习' }
]

const datesDisplay = computed(() => {
  if (form.selectedDates.length === 0) return '未选择日期'
  if (form.selectedDates.length === 1) return form.selectedDates[0]
  
  const sorted = [...form.selectedDates].sort()
  const ranges: string[] = []
  let rangeStart = sorted[0]
  let prevDate = sorted[0]
  
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]
    const prev = new Date(prevDate)
    const curr = new Date(current)
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffDays === 1) {
      prevDate = current
    } else {
      if (rangeStart === prevDate) {
        ranges.push(rangeStart)
      } else {
        ranges.push(`${rangeStart} - ${prevDate}`)
      }
      rangeStart = current
      prevDate = current
    }
  }
  
  if (rangeStart === prevDate) {
    ranges.push(rangeStart)
  } else {
    ranges.push(`${rangeStart} - ${prevDate}`)
  }
  
  return ranges.join('、')
})

function handleSubmit() {
  if (!validateTitle()) return
  
  const sortedDates = [...form.selectedDates].sort()
  
  emit('submit', {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    timeType: 'fullday',
    startTime: sortedDates[0],
    endTime: sortedDates[sortedDates.length - 1],
    repeatType: sortedDates.length > 1 ? 'custom' : 'none',
    repeatDates: sortedDates,
    totalPoints: form.totalPoints,
    evaluationDimensions: evaluationDimensions.value,
    completionType: form.completionType,
    completionCondition: form.completionCondition || undefined,
    isActive: true
  })
}

onMounted(() => {
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  form.selectedDates = [today]
})
</script>

<template>
  <div class="task-create-form">
    <div class="form-header">
      <h2 class="form-title">创建新任务</h2>
      <p class="form-subtitle">填写以下信息来创建你的任务</p>
    </div>

    <div class="form-body">
      <section class="section">
        <div class="section-title-bar">
          <span class="section-icon">📋</span>
          <h3 class="section-title">任务信息</h3>
        </div>

        <div class="field-row">
          <label class="field-label required">任务名称</label>
          <div class="input-wrap" :class="{ error: titleError }">
            <input
              v-model="form.title"
              type="text"
              class="form-input"
              placeholder="输入任务名称..."
              @blur="validateTitle"
              @input="titleError = ''"
            />
            <transition name="fade">
              <span v-if="titleError" class="error-msg">{{ titleError }}</span>
            </transition>
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">任务详情</label>
          <textarea
            v-model="form.description"
            class="form-textarea"
            placeholder="描述任务的详细内容（可选）..."
            rows="3"
          ></textarea>
        </div>

        <div class="field-row">
          <label class="field-label">任务分类</label>
          <div class="category-selector">
            <div class="category-list">
              <button
                v-for="cat in allCategories"
                :key="cat.id"
                class="category-chip"
                :class="{ active: form.category === cat.id }"
                :style="{ '--chip-color': cat.color }"
                @click="form.category = cat.id"
              >
                <span class="chip-dot"></span>
                {{ cat.name }}
              </button>
            </div>
            <button class="add-category-btn" @click="showCategoryModal = true">
              <span>＋</span> 添加新分类
            </button>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-title-bar">
          <span class="section-icon">🎯</span>
          <h3 class="section-title">完成方式</h3>
        </div>

        <div class="field-row">
          <div class="completion-options">
            <button
              v-for="opt in [
                { value: 'continuous', label: '持续型', desc: '从开始到结束日期持续保持；积分按天平均计算', icon: '📈' },
                { value: 'checkin', label: '签到型', desc: '基于指定时间范围内的签到来完成任务', icon: '✅' },
                { value: 'hybrid', label: '混合型', desc: '持续到满足特定完成条件为止；积分按实际持续时间平均计算', icon: '🔄' }
              ]"
              :key="opt.value"
              class="completion-card"
              :class="{ active: form.completionType === opt.value }"
              @click="form.completionType = opt.value as CompletionType"
            >
              <span class="comp-icon">{{ opt.icon }}</span>
              <div class="comp-info">
                <span class="comp-label">{{ opt.label }}</span>
                <span class="comp-desc">{{ opt.desc }}</span>
              </div>
              <span class="comp-check" :class="{ visible: form.completionType === opt.value }">✓</span>
            </button>
          </div>
        </div>

        <transition name="slide-fade">
          <div v-if="form.completionType === 'hybrid'" class="field-row condition-field">
            <label class="field-label">完成条件</label>
            <input
              v-model="form.completionCondition"
              type="text"
              class="form-input"
              placeholder="例如：读完这本书、跑完50公里..."
            />
          </div>
        </transition>
      </section>

      <section class="section">
        <div class="section-title-bar">
          <span class="section-icon">📅</span>
          <h3 class="section-title">日期配置</h3>
        </div>

        <div class="field-row">
          <label class="field-label">选择日期</label>
          <div class="date-config-area">
            <div class="selected-dates-display" @click="showDatePicker = !showDatePicker">
              <span class="dates-text">{{ datesDisplay }}</span>
              <span class="dates-count" v-if="form.selectedDates.length > 0">
                {{ form.selectedDates.length }}天
              </span>
              <span class="toggle-icon" :class="{ open: showDatePicker }">▼</span>
            </div>
            
            <Transition name="slide-down">
              <div v-if="showDatePicker" class="calendar-container">
                <div class="quick-select-panel">
                  <div class="quick-select-title">快捷选择</div>
                  <div class="quick-select-list">
                    <button
                      v-for="opt in quickSelectOptions"
                      :key="opt.key"
                      class="quick-select-btn"
                      :class="{ active: activeQuickSelect === opt.key }"
                      @click="
                        opt.key === 'everyday' && selectEveryday();
                        opt.key === 'thisWeek' && selectThisWeek();
                        opt.key === 'nextWeek' && selectNextWeek();
                        opt.key === 'ebbinghaus' && selectEbbinghaus();
                      "
                    >
                      <span class="qs-icon">{{ opt.icon }}</span>
                      <div class="qs-info">
                        <span class="qs-label">{{ opt.label }}</span>
                        <span class="qs-desc">{{ opt.desc }}</span>
                      </div>
                    </button>
                  </div>
                </div>
                <div class="calendar-main">
                  <TaskCalendar
                    :model-value="form.selectedDates"
                    mode="multiple"
                    @update:model-value="handleCalendarUpdate"
                    @select="handleDateSelect"
                  />
                  <div v-if="form.selectedDates.length > 0" class="dates-actions">
                    <button class="clear-btn" @click="form.selectedDates = []; activeQuickSelect = null">清除全部</button>
                  </div>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-title-bar">
          <span class="section-icon">⭐</span>
          <h3 class="section-title">积分配置</h3>
        </div>

        <div class="field-row">
          <label class="field-label">总积分</label>
          <div class="points-input-wrap">
            <input
              v-model.number="form.totalPoints"
              type="number"
              class="form-input points-input"
              min="1"
              max="1000"
            />
            <span class="points-unit">分</span>
            <div class="points-hint">设置完成此任务可获得的最高积分（1-1000）</div>
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">评分维度</label>
          <DimensionConfig 
            v-model="evaluationDimensions"
            :current-category="form.category"
            :tasks="taskStore.tasks"
            :categories="allCategories"
          />
        </div>
      </section>
    </div>

    <div class="form-actions">
      <AnimeButton type="secondary" @click="emit('cancel')">取消</AnimeButton>
      <AnimeButton :disabled="!canSubmit" @click="handleSubmit">
        创建任务
      </AnimeButton>
    </div>

    <CategoryModal
      :visible="showCategoryModal"
      @update:visible="showCategoryModal = $event"
      @confirm="handleCategoryAdd"
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.task-create-form {
  max-width: 720px;
  margin: 0 auto;
  padding: $spacing-xl $spacing-lg;
}

.form-header {
  text-align: center;
  margin-bottom: $spacing-xl;
  
  .form-title {
    font-size: 26px;
    font-weight: 700;
    background: linear-gradient(135deg, $sakura-dark, $ai);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: $spacing-xs;
  }
  
  .form-subtitle {
    font-size: $font-size-base;
    color: $gray-500;
  }
}

.form-body {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.section {
  @include glass-card(0.7, 16px);
  padding: $spacing-lg;
}

.section-title-bar {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-bottom: $spacing-lg;
  padding-bottom: $spacing-md;
  border-bottom: 2px solid rgba($sakura-light, 0.35);
  
  .section-icon {
    font-size: 20px;
  }
  
  .section-title {
    font-size: $font-size-lg;
    font-weight: 600;
    color: $gray-800;
  }
}

.field-row {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  margin-bottom: $spacing-md;
  
  &:last-child {
    margin-bottom: 0;
  }
}

.field-label {
  font-size: $font-size-sm;
  font-weight: 600;
  color: $gray-600;
  
  &.required::after {
    content: ' *';
    color: $danger;
  }
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba($gray-300, 0.8);
  border-radius: $border-radius;
  font-size: $font-size-base;
  transition: $transition-fast;
  
  &:focus {
    outline: none;
    border-color: $sakura;
    box-shadow: 0 0 0 4px rgba($sakura, 0.12);
  }
}

.form-textarea {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba($gray-300, 0.8);
  border-radius: $border-radius;
  font-size: $font-size-base;
  resize: vertical;
  min-height: 80px;
  font-family: inherit;
  transition: $transition-fast;
  
  &:focus {
    outline: none;
    border-color: $sakura;
    box-shadow: 0 0 0 4px rgba($sakura, 0.12);
  }
}

.input-wrap {
  position: relative;
  
  &.error .form-input {
    border-color: $danger;
    
    &:focus {
      box-shadow: 0 0 0 4px rgba($danger, 0.12);
    }
  }
}

.error-msg {
  position: absolute;
  bottom: -20px;
  left: 0;
  font-size: $font-size-xs;
  color: $danger;
}

.category-selector {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.category-list {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-sm;
}

.category-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.65);
  border: 2px solid transparent;
  border-radius: 24px;
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-700;
  cursor: pointer;
  transition: $transition-base;
  
  .chip-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--chip-color, $sakura);
  }
  
  &:hover {
    background: rgba(255, 255, 255, 0.85);
    transform: translateY(-1px);
  }
  
  &.active {
    border-color: var(--chip-color, $sakura);
    background: color-mix(in srgb, var(--chip-color, $sakura) 10%, white);
    box-shadow: 0 2px 10px rgba($sakura, 0.15);
  }
}

.add-category-btn {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  background: none;
  border: 1.5px dashed $gray-400;
  border-radius: 20px;
  font-size: $font-size-xs;
  color: $gray-500;
  cursor: pointer;
  transition: $transition-fast;
  
  span {
    font-weight: 700;
  }
  
  &:hover {
    border-color: $sakura;
    color: $sakura;
    background: rgba($sakura-light, 0.08);
  }
}

.completion-options {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.completion-card {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid transparent;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-base;
  position: relative;
  
  &:hover {
    background: rgba(255, 255, 255, 0.8);
  }
  
  &.active {
    border-color: $matcha;
    background: rgba($matcha-light, 0.1);
  }
  
  .comp-icon {
    font-size: 28px;
    flex-shrink: 0;
  }
  
  .comp-info {
    flex: 1;
    
    .comp-label {
      display: block;
      font-weight: 600;
      font-size: $font-size-base;
      color: $gray-800;
    }
    
    .comp-desc {
      display: block;
      font-size: $font-size-xs;
      color: $gray-500;
      margin-top: 2px;
      line-height: 1.4;
    }
  }
  
  .comp-check {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: $gray-200;
    color: transparent;
    font-weight: 700;
    font-size: 14px;
    transition: $transition-base;
    flex-shrink: 0;
    
    &.visible {
      background: $matcha;
      color: white;
    }
  }
}

.condition-field {
  animation: slideDown 0.25s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.date-config-area {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.selected-dates-display {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.6);
  border: 1.5px solid rgba($gray-300, 0.8);
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.85);
    border-color: $sakura;
  }
  
  .dates-text {
    flex: 1;
    font-size: $font-size-base;
    color: $gray-800;
  }
  
  .dates-count {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $sakura-dark;
    background: rgba($sakura-light, 0.25);
    padding: 2px 10px;
    border-radius: 10px;
  }
  
  .toggle-icon {
    font-size: 10px;
    color: $gray-400;
    transition: transform 0.2s ease;
    
    &.open {
      transform: rotate(180deg);
    }
  }
}

.calendar-container {
  display: flex;
  gap: $spacing-md;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.5);
  border-radius: $border-radius;
}

.quick-select-panel {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  min-width: 140px;
  flex-shrink: 0;
}

.quick-select-title {
  font-size: $font-size-sm;
  font-weight: 600;
  color: $gray-600;
  padding-bottom: $spacing-xs;
  border-bottom: 1px solid rgba($gray-200, 0.6);
}

.quick-select-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.quick-select-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid transparent;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-base;
  text-align: left;

  .qs-icon {
    font-size: 18px;
    flex-shrink: 0;
  }

  .qs-info {
    display: flex;
    flex-direction: column;
    gap: 1px;

    .qs-label {
      font-size: $font-size-sm;
      font-weight: 600;
      color: $gray-800;
      line-height: 1.2;
    }

    .qs-desc {
      font-size: 10px;
      color: $gray-400;
      line-height: 1.2;
    }
  }

  &:hover {
    background: rgba(255, 255, 255, 0.85);
    transform: translateX(2px);
  }

  &.active {
    border-color: $sakura;
    background: rgba($sakura-light, 0.15);

    .qs-label {
      color: $sakura-dark;
    }
  }
}

.calendar-main {
  flex: 1;
  min-width: 0;
}

.dates-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: $spacing-sm;
  padding-top: $spacing-sm;
  border-top: 1px solid rgba($gray-200, 0.6);
}

.clear-btn {
  font-size: $font-size-xs;
  color: $gray-500;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 12px;
  
  &:hover {
    color: $danger;
  }
}

.points-input-wrap {
  position: relative;
  
  .points-input {
    max-width: 200px;
    padding-right: 48px;
  }
  
  .points-unit {
    position: absolute;
    right: 44px;
    top: 50%;
    transform: translateY(-50%);
    font-size: $font-size-sm;
    color: $gray-400;
    font-weight: 500;
  }
  
  .points-hint {
    margin-top: 4px;
    font-size: $font-size-xs;
    color: $gray-400;
  }
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-md;
  margin-top: $spacing-lg;
  padding: $spacing-lg 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-fade-enter-active {
  transition: all 0.3s ease;
}

.slide-fade-leave-active {
  transition: all 0.15s ease;
}

.slide-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
}

.slide-down-enter-to,
.slide-down-leave-from {
  max-height: 600px;
}

@media (max-width: 640px) {
  .task-create-form {
    padding: $spacing-md $spacing-sm;
  }
  
  .section {
    padding: $spacing-md;
  }
  
  .form-actions {
    flex-direction: column;
    
    button {
      width: 100%;
    }
  }

  .calendar-container {
    flex-direction: column;
  }

  .quick-select-panel {
    min-width: auto;

    .quick-select-list {
      flex-direction: row;
      flex-wrap: wrap;
    }

    .quick-select-btn {
      flex: 1;
      min-width: 120px;
    }
  }
}
</style>
