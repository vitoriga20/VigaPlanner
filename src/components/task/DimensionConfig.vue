<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { EvaluationDimension, Task, TaskCategory } from '@/types'
import { generateUUID } from '@/utils/uuid'
import DimensionImportModal from './DimensionImportModal.vue'

type ImportSource = 'same-category' | 'all'
type ImportMode = 'replace' | 'append'

interface DimensionHistory {
  timestamp: number
  dimensions: EvaluationDimension[]
}

const props = withDefaults(defineProps<{
  modelValue: EvaluationDimension[]
  currentCategory?: string
  tasks?: Task[]
  categories?: TaskCategory[]
}>(), {
  modelValue: () => [],
  currentCategory: '',
  tasks: () => [],
  categories: () => []
})

const emit = defineEmits<{
  'update:modelValue': [value: EvaluationDimension[]]
}>()

const dimensions = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const totalWeight = computed(() =>
  dimensions.value.reduce((sum, d) => sum + d.weight, 0)
)

const isWeightValid = computed(() => Math.abs(totalWeight.value - 1) < 0.01)

function addDimension() {
  dimensions.value = [
    ...dimensions.value,
    {
      id: generateUUID(),
      name: '',
      weight: 0,
      description: ''
    }
  ]
}

function removeDimension(index: number) {
  if (dimensions.value.length > 1) {
    dimensions.value = dimensions.value.filter((_, i) => i !== index)
  }
}

function updateDimension(index: number, field: keyof EvaluationDimension, value: string | number) {
  const updated = [...dimensions.value]
  updated[index] = { ...updated[index], [field]: value }
  dimensions.value = updated
}

function autoDistributeWeight() {
  if (dimensions.value.length === 0) return
  const avg = parseFloat((1 / dimensions.value.length).toFixed(2))
  dimensions.value = dimensions.value.map(d => ({ ...d, weight: avg }))
}

const showImportModal = ref(false)
const importSource = ref<ImportSource>('same-category')
const showImportDropdown = ref(false)

const undoStack = ref<DimensionHistory[]>([])
const MAX_UNDO_STEPS = 10
const showUndoToast = ref(false)
const undoToastTimer = ref<ReturnType<typeof setTimeout> | null>(null)

function saveToUndoStack() {
  undoStack.value.push({
    timestamp: Date.now(),
    dimensions: JSON.parse(JSON.stringify(dimensions.value))
  })
  if (undoStack.value.length > MAX_UNDO_STEPS) {
    undoStack.value.shift()
  }
}

function undo() {
  if (undoStack.value.length === 0) return
  const lastState = undoStack.value.pop()
  if (lastState) {
    dimensions.value = lastState.dimensions
    hideUndoToast()
  }
}

function showUndoToastMessage() {
  showUndoToast.value = true
  if (undoToastTimer.value) {
    clearTimeout(undoToastTimer.value)
  }
  undoToastTimer.value = setTimeout(() => {
    hideUndoToast()
  }, 6000)
}

function hideUndoToast() {
  showUndoToast.value = false
  if (undoToastTimer.value) {
    clearTimeout(undoToastTimer.value)
    undoToastTimer.value = null
  }
}

function handleImport(
  importedDimensions: EvaluationDimension[],
  _sourceTask: Task,
  mode: ImportMode
) {
  saveToUndoStack()

  if (mode === 'replace') {
    dimensions.value = importedDimensions
  } else {
    dimensions.value = [...dimensions.value, ...importedDimensions]
  }

  showUndoToastMessage()
}

function openImportModal(source: ImportSource) {
  importSource.value = source
  showImportModal.value = true
  showImportDropdown.value = false
}

function closeImportDropdown() {
  showImportDropdown.value = false
}

function handleClickOutside(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (showImportDropdown.value && !target.closest('.import-dropdown')) {
    closeImportDropdown()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  if (undoToastTimer.value) {
    clearTimeout(undoToastTimer.value)
  }
})
</script>

<template>
  <div class="dimension-config">
    <div class="dimension-list">
      <TransitionGroup name="dimension" tag="div" class="list-inner">
        <div
          v-for="(dim, index) in dimensions"
          :key="dim.id"
          class="dimension-item"
        >
          <div class="dim-header">
            <span class="dim-index">#{{ index + 1 }}</span>
            <button
              v-if="dimensions.length > 1"
              class="remove-btn"
              @click="removeDimension(index)"
              title="删除此维度"
            >✕</button>
          </div>
          <div class="dim-fields">
            <div class="field-group">
              <label>维度名称</label>
              <input
                type="text"
                :value="dim.name"
                placeholder="如：完成度、质量、效率..."
                class="dim-input"
                @input="updateDimension(index, 'name', ($event.target as HTMLInputElement).value)"
              />
            </div>
            <div class="field-group field-weight">
              <label>权重</label>
              <div class="weight-input-wrap">
                <input
                  type="number"
                  :value="dim.weight"
                  min="0"
                  max="1"
                  step="0.05"
                  class="dim-input weight-input"
                  @input="updateDimension(index, 'weight', Number(($event.target as HTMLInputElement).value))"
                />
                <span class="weight-unit"></span>
              </div>
            </div>
          </div>
          <div class="field-group">
            <label>描述（可选）</label>
            <textarea
              :value="dim.description"
              placeholder="简要描述该评分维度..."
              class="dim-textarea"
              rows="2"
              @input="updateDimension(index, 'description', ($event.target as HTMLTextAreaElement).value)"
            ></textarea>
          </div>
        </div>
      </TransitionGroup>
    </div>

    <div class="dimension-footer">
      <div class="weight-status">
        <div class="status-bar">
          <span class="status-label">权重总计：</span>
          <span
            class="status-value"
            :class="{ valid: isWeightValid, invalid: !isWeightValid }"
          >{{ totalWeight.toFixed(2) }}</span>
          <span class="status-target"> / 1.00</span>
        </div>
        <div class="progress-track">
          <div
            class="progress-fill"
            :class="{ valid: isWeightValid, invalid: !isWeightValid }"
            :style="{ width: Math.min(totalWeight * 100, 100) + '%' }"
          ></div>
        </div>
        <span v-if="!isWeightValid" class="hint-text">权重总和需等于 1.00</span>
      </div>
      <div class="action-bar">
        <button class="auto-btn" @click="autoDistributeWeight" title="自动均分权重">
          均分权重
        </button>

        <div class="import-dropdown">
          <button
            class="import-btn"
            @click.stop="showImportDropdown = !showImportDropdown"
            title="从已有任务导入评分维度"
          >
            📥 导入维度
          </button>

          <Transition name="dropdown">
            <div v-if="showImportDropdown" class="dropdown-menu">
              <button
                class="dropdown-item"
                @click="openImportModal('same-category')"
              >
                📚 从同类型任务导入
              </button>
              <button
                class="dropdown-item"
                @click="openImportModal('all')"
              >
                📋 从所有任务导入
              </button>
            </div>
          </Transition>
        </div>

        <button class="add-btn" @click="addDimension">
          <span class="plus">+</span> 添加维度
        </button>
      </div>
    </div>

    <DimensionImportModal
      v-model:visible="showImportModal"
      :import-source="importSource"
      :current-category="currentCategory"
      :tasks="tasks"
      :categories="categories"
      @import="handleImport"
    />

    <Transition name="undo-toast">
      <div v-if="showUndoToast" class="undo-toast">
        <span class="undo-toast-text">已导入评分维度</span>
        <button class="undo-toast-btn" @click="undo">撤销</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.dimension-config {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
  position: relative;
}

.list-inner {
  display: flex;
  flex-direction: column;
  gap: $spacing-md;
}

.dimension-item {
  @include glass-card(0.65, 12px);
  padding: $spacing-md;
  transition: $transition-base;

  &:hover {
    background: rgba(255, 255, 255, 0.75);
  }
}

.dim-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: $spacing-sm;

  .dim-index {
    font-size: $font-size-xs;
    font-weight: 700;
    color: $sakura;
    background: rgba($sakura-light, 0.25);
    padding: 2px 10px;
    border-radius: 10px;
  }
}

.remove-btn {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba($danger, 0.08);
  color: $danger;
  font-size: 13px;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($danger, 0.2);
    transform: scale(1.1);
  }
}

.dim-fields {
  display: flex;
  gap: $spacing-sm;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;

  &.field-weight {
    flex: 0 0 100px;
  }

  label {
    font-size: $font-size-xs;
    font-weight: 500;
    color: $gray-500;
  }
}

.dim-input {
  padding: 8px 12px;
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

.weight-input-wrap {
  position: relative;

  .weight-unit {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-size: $font-size-xs;
    color: $gray-400;
  }
}

.dim-textarea {
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba($gray-300, 0.7);
  border-radius: $border-radius-sm;
  font-size: $font-size-sm;
  resize: vertical;
  min-height: 48px;
  font-family: inherit;
  transition: $transition-fast;

  &:focus {
    outline: none;
    border-color: $sakura;
    box-shadow: 0 0 0 3px rgba($sakura, 0.1);
  }
}

.dimension-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $spacing-md;
  flex-wrap: wrap;
}

.weight-status {
  flex: 1;
  min-width: 180px;
}

.status-bar {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: 6px;

  .status-label {
    font-size: $font-size-sm;
    color: $gray-600;
  }

  .status-value {
    font-size: $font-size-lg;
    font-weight: 700;

    &.valid { color: $matcha; }
    &.invalid { color: $danger; }
  }

  .status-target {
    font-size: $font-size-sm;
    color: $gray-400;
  }
}

.progress-track {
  height: 6px;
  background: rgba($gray-200, 0.8);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.4s ease;

  &.valid { background: linear-gradient(90deg, $matcha-light, $matcha); }
  &.invalid { background: linear-gradient(90deg, #ffcccb, $danger); }
}

.hint-text {
  display: block;
  margin-top: 4px;
  font-size: $font-size-xs;
  color: $danger;
}

.action-bar {
  display: flex;
  gap: $spacing-sm;
  align-items: center;
  flex-wrap: wrap;
}

.auto-btn {
  padding: 8px 14px;
  background: rgba($ai-light, 0.25);
  border: 1.5px solid rgba($ai, 0.3);
  border-radius: $border-radius-sm;
  color: $ai-dark;
  font-size: $font-size-xs;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($ai-light, 0.4);
    transform: translateY(-1px);
  }
}

.import-dropdown {
  position: relative;
  display: inline-block;
}

.import-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  background: rgba($ai-light, 0.25);
  border: 1.5px solid rgba($ai, 0.3);
  border-radius: $border-radius-sm;
  color: $ai-dark;
  font-size: $font-size-xs;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($ai-light, 0.4);
    transform: translateY(-1px);
  }
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  border: 1px solid rgba($gray-200, 0.8);
  border-radius: $border-radius-sm;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  z-index: 100;
  min-width: 190px;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  background: none;
  border: none;
  text-align: left;
  font-size: $font-size-sm;
  color: $gray-700;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($sakura-light, 0.15);
    color: $sakura-dark;
  }
}

.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border-radius: $border-radius-sm;
  color: white;
  font-size: $font-size-sm;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-base;
  box-shadow: 0 3px 10px rgba($sakura, 0.25);

  .plus {
    font-size: 16px;
    font-weight: 700;
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 14px rgba($sakura, 0.35);
  }
}

.undo-toast {
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: 8px 16px;
  background: rgba($gray-800, 0.9);
  backdrop-filter: blur(8px);
  border-radius: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  z-index: 50;
  white-space: nowrap;
}

.undo-toast-text {
  font-size: $font-size-sm;
  color: rgba(255, 255, 255, 0.9);
}

.undo-toast-btn {
  padding: 3px 12px;
  background: $sakura;
  border: none;
  border-radius: 12px;
  font-size: $font-size-xs;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: $sakura-dark;
  }
}

.dimension-enter-active,
.dimension-leave-active {
  transition: all 0.3s ease;
}

.dimension-enter-from {
  opacity: 0;
  transform: translateX(-16px);
}

.dimension-leave-to {
  opacity: 0;
  transform: translateX(16px);
  position: absolute;
  width: calc(100% - #{$spacing-md * 2});
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.undo-toast-enter-active,
.undo-toast-leave-active {
  transition: all 0.3s ease;
}

.undo-toast-enter-from,
.undo-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}

@media (max-width: 480px) {
  .dim-fields {
    flex-direction: column;
  }

  .field-weight {
    flex: 1 !important;
  }

  .dimension-footer {
    flex-direction: column;
  }

  .action-bar {
    width: 100%;
    justify-content: stretch;

    .auto-btn, .import-btn, .add-btn {
      flex: 1;
      justify-content: center;
    }
  }

  .dropdown-menu {
    left: 0;
    right: 0;
    min-width: auto;
  }
}
</style>
