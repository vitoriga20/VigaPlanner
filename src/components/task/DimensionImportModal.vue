<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Task, EvaluationDimension, TaskCategory } from '@/types'
import { generateUUID } from '@/utils/uuid'

type ImportSource = 'same-category' | 'all'
type ImportMode = 'replace' | 'append'

const props = defineProps<{
  visible: boolean
  importSource: ImportSource
  currentCategory: string
  tasks: Task[]
  categories: TaskCategory[]
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'import': [dimensions: EvaluationDimension[], sourceTask: Task, mode: ImportMode]
}>()

const searchQuery = ref('')
const selectedTaskId = ref<string | null>(null)
const importMode = ref<ImportMode>('replace')

const filteredTasks = computed(() => {
  let result = props.tasks.filter(task =>
    task?.isActive &&
    Array.isArray(task?.evaluationDimensions) &&
    task.evaluationDimensions.length > 0
  )

  if (props.importSource === 'same-category' && props.currentCategory) {
    result = result.filter(task => task.category === props.currentCategory)
  }

  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase().trim()
    result = result.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.evaluationDimensions.some(dim =>
        dim.name.toLowerCase().includes(query) ||
        (dim.description && dim.description.toLowerCase().includes(query))
      )
    )
  }

  return result.sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
})

const selectedTask = computed(() =>
  props.tasks.find(t => t.id === selectedTaskId.value) ?? null
)

function getCategoryInfo(categoryId: string): TaskCategory | undefined {
  return props.categories.find(c => c.id === categoryId)
}

function getCategoryName(categoryId: string): string {
  return getCategoryInfo(categoryId)?.name ?? '未分类'
}

function getCategoryIcon(categoryId: string): string {
  const icon = getCategoryInfo(categoryId)?.icon
  const iconMap: Record<string, string> = {
    book: '📚',
    'user-check': '🧘',
    heart: '❤️',
    star: '⭐',
    coffee: '☕'
  }
  return icon ? (iconMap[icon] ?? '📋') : '📋'
}

function formatCreatedAt(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  } catch {
    return ''
  }
}

function handleImport() {
  if (!selectedTask.value) return

  const dimensions = selectedTask.value.evaluationDimensions.map(dim => ({
    ...dim,
    id: generateUUID()
  }))

  emit('import', dimensions, selectedTask.value, importMode.value)
  handleClose()
}

function handleClose() {
  emit('update:visible', false)
  selectedTaskId.value = null
  searchQuery.value = ''
  importMode.value = 'replace'
}

watch(() => props.visible, (val) => {
  if (!val) {
    selectedTaskId.value = null
    searchQuery.value = ''
    importMode.value = 'replace'
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="dim-modal">
      <div v-if="visible" class="dim-modal-overlay" @click.self="handleClose">
        <div class="dim-modal-container">
          <div class="dim-modal-header">
            <h3 class="dim-modal-title">选择要导入的任务</h3>
            <button class="dim-modal-close" @click="handleClose">×</button>
          </div>

          <div class="dim-modal-body">
            <div class="search-wrap">
              <span class="search-icon">🔍</span>
              <input
                v-model="searchQuery"
                placeholder="搜索任务或维度..."
                class="search-input"
              />
              <button
                v-if="searchQuery"
                class="search-clear"
                @click="searchQuery = ''"
              >✕</button>
            </div>

            <div class="task-list">
              <div
                v-for="task in filteredTasks"
                :key="task.id"
                class="task-card"
                :class="{ selected: selectedTaskId === task.id }"
                @click="selectedTaskId = task.id"
              >
                <div class="task-card-header">
                  <span class="task-title">{{ task.title }}</span>
                  <span class="task-category">
                    {{ getCategoryIcon(task.category) }} {{ getCategoryName(task.category) }}
                  </span>
                </div>
                <div class="task-dimensions">
                  <span
                    v-for="dim in task.evaluationDimensions"
                    :key="dim.id"
                    class="dim-tag"
                  >{{ dim.name }}({{ dim.weight }})</span>
                </div>
                <div v-if="task.createdAt" class="task-meta">
                  创建于 {{ formatCreatedAt(task.createdAt) }}
                </div>
              </div>

              <div v-if="filteredTasks.length === 0" class="empty-state">
                <div class="empty-icon">📭</div>
                <div class="empty-text">
                  {{ importSource === 'same-category' ? '暂无同类型任务' : '暂无可导入的任务' }}
                </div>
                <div class="empty-hint">
                  {{ importSource === 'same-category' ? '可以尝试从所有任务中导入' : '请先创建任务并设置评分维度' }}
                </div>
              </div>
            </div>
          </div>

          <div class="import-mode-selector">
            <span class="mode-label">导入模式:</span>
            <label class="mode-option">
              <input type="radio" v-model="importMode" value="replace" />
              <span class="mode-radio" :class="{ active: importMode === 'replace' }"></span>
              <span>替换现有维度</span>
            </label>
            <label class="mode-option">
              <input type="radio" v-model="importMode" value="append" />
              <span class="mode-radio" :class="{ active: importMode === 'append' }"></span>
              <span>追加到现有维度</span>
            </label>
          </div>

          <div class="dim-modal-footer">
            <button class="btn-cancel" @click="handleClose">取消</button>
            <button
              class="btn-confirm"
              :disabled="!selectedTaskId"
              @click="handleImport"
            >
              导入选中任务
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.dim-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: $spacing-md;
}

.dim-modal-container {
  @include glass-card(0.92, 20px);
  width: 100%;
  max-width: 560px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.dim-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: $spacing-lg $spacing-lg $spacing-md;
  border-bottom: 1px solid rgba($gray-200, 0.6);
}

.dim-modal-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
}

.dim-modal-close {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba($gray-200, 0.4);
  border: none;
  border-radius: 50%;
  font-size: 18px;
  color: $gray-600;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($gray-200, 0.7);
    color: $gray-800;
  }
}

.dim-modal-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: $spacing-md $spacing-lg;
  gap: $spacing-md;
}

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;

  .search-icon {
    position: absolute;
    left: 12px;
    font-size: 14px;
    pointer-events: none;
  }

  .search-input {
    width: 100%;
    padding: 10px 36px 10px 36px;
    background: rgba(255, 255, 255, 0.7);
    border: 1.5px solid rgba($gray-300, 0.7);
    border-radius: $border-radius-sm;
    font-size: $font-size-sm;
    transition: $transition-fast;

    &:focus {
      outline: none;
      border-color: $sakura;
      box-shadow: 0 0 0 3px rgba($sakura, 0.1);
    }
  }

  .search-clear {
    position: absolute;
    right: 8px;
    width: 22px;
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba($gray-300, 0.5);
    border: none;
    border-radius: 50%;
    font-size: 10px;
    color: $gray-600;
    cursor: pointer;
    transition: $transition-fast;

    &:hover {
      background: rgba($gray-300, 0.8);
    }
  }
}

.task-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  max-height: 340px;
  padding-right: 4px;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba($gray-300, 0.6);
    border-radius: 2px;
  }
}

.task-card {
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.55);
  border: 2px solid transparent;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba(255, 255, 255, 0.8);
    border-color: rgba($sakura-light, 0.4);
  }

  &.selected {
    border-color: $sakura;
    background: rgba($sakura-light, 0.12);
    box-shadow: 0 2px 8px rgba($sakura, 0.15);
  }
}

.task-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-sm;
  margin-bottom: 6px;
}

.task-title {
  font-size: $font-size-base;
  font-weight: 600;
  color: $gray-800;
  @include text-ellipsis(1);
}

.task-category {
  font-size: $font-size-xs;
  color: $gray-500;
  white-space: nowrap;
  flex-shrink: 0;
}

.task-dimensions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
}

.dim-tag {
  display: inline-block;
  padding: 1px 8px;
  background: rgba($ai-light, 0.2);
  border-radius: 10px;
  font-size: $font-size-xs;
  color: $ai-dark;
}

.task-meta {
  font-size: $font-size-xs;
  color: $gray-400;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: $spacing-xl $spacing-md;
  gap: $spacing-sm;

  .empty-icon {
    font-size: 40px;
  }

  .empty-text {
    font-size: $font-size-base;
    font-weight: 500;
    color: $gray-600;
  }

  .empty-hint {
    font-size: $font-size-sm;
    color: $gray-400;
  }
}

.import-mode-selector {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-md $spacing-lg;
  background: rgba($gray-100, 0.5);
  border-top: 1px solid rgba($gray-200, 0.6);

  .mode-label {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $gray-600;
    white-space: nowrap;
  }

  .mode-option {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: $font-size-sm;
    color: $gray-700;
    cursor: pointer;

    input[type="radio"] {
      display: none;
    }
  }

  .mode-radio {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid $gray-400;
    position: relative;
    transition: $transition-fast;

    &.active {
      border-color: $sakura;

      &::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: $sakura;
      }
    }
  }
}

.dim-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
  padding: $spacing-md $spacing-lg $spacing-lg;
}

.btn-cancel {
  padding: 8px 20px;
  background: rgba($gray-200, 0.5);
  border: none;
  border-radius: $border-radius-sm;
  font-size: $font-size-sm;
  color: $gray-600;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($gray-200, 0.8);
  }
}

.btn-confirm {
  padding: 8px 20px;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border: none;
  border-radius: $border-radius-sm;
  font-size: $font-size-sm;
  font-weight: 500;
  color: white;
  cursor: pointer;
  transition: $transition-base;
  box-shadow: 0 3px 10px rgba($sakura, 0.25);

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 5px 14px rgba($sakura, 0.35);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.dim-modal-enter-active,
.dim-modal-leave-active {
  transition: all 0.25s ease;
}

.dim-modal-enter-from,
.dim-modal-leave-to {
  opacity: 0;

  .dim-modal-container {
    transform: scale(0.95) translateY(10px);
  }
}

.dim-modal-enter-to,
.dim-modal-leave-from {
  .dim-modal-container {
    transform: scale(1) translateY(0);
  }
}

@media (max-width: 480px) {
  .dim-modal-container {
    max-height: 90vh;
  }

  .import-mode-selector {
    flex-wrap: wrap;
    gap: $spacing-sm;
  }

  .task-list {
    max-height: 260px;
  }
}
</style>
