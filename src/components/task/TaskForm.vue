<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Task, EvaluationDimension } from '@/types'
import { generateUUID } from '@/utils/uuid'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'

const props = defineProps<{
  task?: Task
}>()

const emit = defineEmits<{
  submit: [task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>]
  cancel: []
}>()

const title = ref(props.task?.title || '')
const description = ref(props.task?.description || '')
const category = ref(props.task?.category || 'study')
const timeType = ref<'point' | 'period' | 'fullday'>(props.task?.timeType || 'point')
const startTime = ref(props.task?.startTime || new Date().toISOString())
const endTime = ref(props.task?.endTime || new Date().toISOString())
const repeatType = ref<'daily' | 'custom' | 'none'>(props.task?.repeatType || 'none')
const repeatDates = ref<string[]>(props.task?.repeatDates || [])
const totalPoints = ref(props.task?.totalPoints || 10)
const evaluationDimensions = ref<EvaluationDimension[]>(
  props.task?.evaluationDimensions || [
    { id: generateUUID(), name: '完成度', weight: 1, description: '任务完成程度' }
  ]
)
const completionType = ref<'continuous' | 'checkin' | 'hybrid'>(props.task?.completionType || 'continuous')
const completionCondition = ref(props.task?.completionCondition || '')

const categories = [
  { value: 'study', label: '学习', icon: 'book' },
  { value: 'sport', label: '运动', icon: 'run' },
  { value: 'reading', label: '阅读', icon: 'read-book' },
  { value: 'work', label: '工作', icon: 'work' },
  { value: 'custom', label: '自定义', icon: 'star' }
]

const totalWeight = computed(() => 
  evaluationDimensions.value.reduce((sum, d) => sum + d.weight, 0)
)

const isWeightValid = computed(() => Math.abs(totalWeight.value - 1) < 0.01)

const addDimension = () => {
  evaluationDimensions.value.push({
    id: generateUUID(),
    name: '',
    weight: 0,
    description: ''
  })
}

const removeDimension = (index: number) => {
  if (evaluationDimensions.value.length > 1) {
    evaluationDimensions.value.splice(index, 1)
  }
}

const handleSubmit = () => {
  if (!title.value.trim() || !isWeightValid.value) return
  
  emit('submit', {
    title: title.value.trim(),
    description: description.value.trim(),
    category: category.value,
    timeType: timeType.value,
    startTime: startTime.value,
    endTime: endTime.value,
    repeatType: repeatType.value,
    repeatDates: repeatDates.value,
    totalPoints: totalPoints.value,
    evaluationDimensions: evaluationDimensions.value,
    completionType: completionType.value,
    completionCondition: completionType.value === 'hybrid' ? completionCondition.value : undefined,
    isActive: true
  })
}
</script>

<template>
  <div class="task-form">
    <div class="form-section">
      <label class="form-label">任务名称 *</label>
      <input v-model="title" type="text" class="anime-input" placeholder="输入任务名称..." />
    </div>
    
    <div class="form-section">
      <label class="form-label">分类</label>
      <div class="category-grid">
        <button
          v-for="cat in categories"
          :key="cat.value"
          class="category-item"
          :class="{ active: category === cat.value }"
          @click="category = cat.value"
        >
          <AppIcon :name="cat.icon" :size="20" class="cat-icon" />
          <span class="cat-label">{{ cat.label }}</span>
        </button>
      </div>
    </div>
    
    <div class="form-section">
      <label class="form-label">时间类型</label>
      <div class="time-type-grid">
        <button
          v-for="type in ['point', 'period', 'fullday']"
          :key="type"
          class="time-type-item"
          :class="{ active: timeType === type }"
          @click="timeType = type as any"
        >
          {{ type === 'point' ? '时间点' : type === 'period' ? '时间段' : '全天' }}
        </button>
      </div>
    </div>
    
    <div class="form-section">
      <label class="form-label">总积分</label>
      <input v-model.number="totalPoints" type="number" class="anime-input" min="1" max="100" />
    </div>
    
    <div class="form-section">
      <label class="form-label">完成方式</label>
      <div class="completion-type-grid">
        <button
          v-for="type in [{ value: 'continuous', label: '持续型' }, { value: 'checkin', label: '打卡型' }, { value: 'hybrid', label: '混合型' }]"
          :key="type.value"
          class="completion-type-item"
          :class="{ active: completionType === type.value }"
          @click="completionType = type.value as any"
        >
          {{ type.label }}
        </button>
      </div>
      <div v-if="completionType === 'hybrid'" class="condition-input">
        <label class="form-label">完成条件</label>
        <input v-model="completionCondition" type="text" class="anime-input" placeholder="例如：连续打卡7天" />
      </div>
    </div>
    
    <div class="form-section">
      <label class="form-label">评价维度</label>
      <div class="dimensions-list">
        <div v-for="(dim, index) in evaluationDimensions" :key="dim.id" class="dimension-item">
          <input v-model="dim.name" type="text" class="anime-input dim-name" placeholder="维度名称" />
          <input v-model.number="dim.weight" type="number" class="anime-input dim-weight" min="0" max="1" step="0.1" />
          <button class="remove-btn" @click="removeDimension(index)">×</button>
        </div>
      </div>
      <div class="weight-status">
        <span :class="{ valid: isWeightValid, invalid: !isWeightValid }">
          权重总计: {{ totalWeight.toFixed(2) }}
        </span>
        <AnimeButton class="add-dimension-btn" @click="addDimension">+ 添加维度</AnimeButton>
      </div>
    </div>
    
    <div class="form-actions">
      <AnimeButton type="secondary" @click="emit('cancel')">取消</AnimeButton>
      <AnimeButton :disabled="!title.trim() || !isWeightValid" @click="handleSubmit">保存</AnimeButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.task-form {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.form-label {
  font-weight: 500;
  color: $gray-700;
}

.anime-input {
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius;
  font-size: $font-size-base;
  
  &:focus {
    outline: none;
    border-color: $sakura;
  }
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: $spacing-sm;
}

.category-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-xs;
  padding: $spacing-sm;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid transparent;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.8);
  }
  
  &.active {
    border-color: $sakura;
    background: rgba($sakura, 0.1);
  }
}

.time-type-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: $spacing-sm;
}

.time-type-item {
  padding: $spacing-sm;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid transparent;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-fast;
  
  &.active {
    border-color: $sakura;
    background: rgba($sakura, 0.1);
  }
}

.completion-type-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: $spacing-sm;
}

.completion-type-item {
  padding: $spacing-sm;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid transparent;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-fast;
  
  &.active {
    border-color: $sakura;
    background: rgba($sakura, 0.1);
  }
}

.condition-input {
  margin-top: $spacing-sm;
}

.dimensions-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.dimension-item {
  display: flex;
  gap: $spacing-sm;
  
  .dim-name { flex: 1; }
  .dim-weight { width: 80px; }
}

.remove-btn {
  width: 32px;
  height: 32px;
  background: rgba($danger, 0.1);
  border: none;
  border-radius: $border-radius-sm;
  color: $danger;
  cursor: pointer;
  
  &:hover {
    background: rgba($danger, 0.2);
  }
}

.weight-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  
  .valid { color: $success; }
  .invalid { color: $danger; }
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-md;
}
</style>
