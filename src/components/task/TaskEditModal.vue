<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import type { Task, EvaluationDimension, TaskCategory } from '@/types'
import { useTaskStore } from '@/stores/task'
import DimensionConfig from './DimensionConfig.vue'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AnimeCard from '@/components/common/AnimeCard.vue'

const props = defineProps<{
  task: Task
}>()

const emit = defineEmits<{
  close: []
}>()

const taskStore = useTaskStore()

const form = reactive({
  title: props.task.title,
  description: props.task.description,
  category: props.task.category,
  totalPoints: props.task.totalPoints
})

const evaluationDimensions = ref<EvaluationDimension[]>(
  JSON.parse(JSON.stringify(props.task.evaluationDimensions))
)

const defaultCategories: TaskCategory[] = [
  { id: 'cat-input', name: '知识输入', icon: 'book', color: '#3c70a6' },
  { id: 'cat-self', name: '自我管理', icon: 'user-check', color: '#9b59b6' },
  { id: 'cat-health', name: '健康维持', icon: 'heart', color: '#e74c3c' },
  { id: 'cat-output', name: '产出创造', icon: 'star', color: '#f39c12' },
  { id: 'cat-life', name: '生活杂项', icon: 'coffee', color: '#1abc9c' }
]

const allCategories = computed(() => defaultCategories)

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
  form.totalPoints > 0
)

function handleSave() {
  if (!validateTitle()) return
  
  taskStore.updateTask(props.task.id, {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    totalPoints: form.totalPoints,
    evaluationDimensions: evaluationDimensions.value
  })
  
  emit('close')
}
</script>

<template>
  <div class="task-edit-modal">
    <AnimeCard>
      <div class="modal-header">
        <h2 class="modal-title">编辑任务</h2>
        <button class="close-btn" @click="emit('close')">×</button>
      </div>
      
      <div class="modal-body">
        <div class="form-section">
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
            <div class="category-list">
              <button
                v-for="cat in defaultCategories"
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
          </div>
        </div>
        
        <div class="form-section">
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
              <div class="points-hint">修改总积分将重新计算所有记录的积分</div>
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
        </div>
      </div>
      
      <div class="modal-actions">
        <AnimeButton type="secondary" @click="emit('close')">取消</AnimeButton>
        <AnimeButton :disabled="!canSubmit" @click="handleSave">
          保存修改
        </AnimeButton>
      </div>
    </AnimeCard>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.task-edit-modal {
  padding: $spacing-lg;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-lg;
}

.modal-title {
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

.modal-body {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.form-section {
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

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-md;
  margin-top: $spacing-lg;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .task-edit-modal {
    padding: $spacing-md $spacing-sm;
  }
  
  .form-section {
    padding: $spacing-md;
  }
  
  .modal-actions {
    flex-direction: column;
    
    button {
      width: 100%;
    }
  }
}
</style>
