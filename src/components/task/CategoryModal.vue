<script setup lang="ts">
import { ref, watch } from 'vue'
import type { TaskCategory } from '@/types'
import { generateUUID } from '@/utils/uuid'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  confirm: [category: TaskCategory]
}>()

const categoryName = ref('')
const categoryIcon = ref('star')
const categoryColor = ref('#eb6b7f')

const iconOptions = [
  { value: 'star', label: '⭐' },
  { value: 'heart', label: '❤️' },
  { value: 'music', label: '🎵' },
  { value: 'game', label: '🎮' },
  { value: 'code', label: '💻' },
  { value: 'art', label: '🎨' },
  { value: 'food', label: '🍜' },
  { value: 'travel', label: '✈️' }
]

const colorOptions = [
  '#eb6b7f', '#5f9e45', '#3c70a6', '#e5cb9e',
  '#9b59b6', '#e67e22', '#1abc9c', '#e74c3c',
  '#3498db', '#f39c12', '#2ecc71', '#e91e63'
]

function handleConfirm() {
  if (!categoryName.value.trim()) return
  const category: TaskCategory = {
    id: generateUUID(),
    name: categoryName.value.trim(),
    icon: categoryIcon.value,
    color: categoryColor.value,
    isCustom: true
  }
  emit('confirm', category)
  resetForm()
}

function handleCancel() {
  emit('update:visible', false)
  resetForm()
}

function resetForm() {
  categoryName.value = ''
  categoryIcon.value = 'star'
  categoryColor.value = '#eb6b7f'
}

watch(() => props.visible, (val) => {
  if (val) {
    resetForm()
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="visible" class="modal-overlay" @click.self="handleCancel">
        <div class="modal-content">
          <div class="modal-header">
            <h3>添加新分类</h3>
            <button class="close-btn" @click="handleCancel">✕</button>
          </div>

          <div class="modal-body">
            <div class="form-group">
              <label>分类名称 *</label>
              <input
                v-model="categoryName"
                type="text"
                class="anime-input"
                placeholder="输入分类名称..."
                maxlength="20"
                @keyup.enter="handleConfirm"
              />
            </div>

            <div class="form-group">
              <label>选择图标</label>
              <div class="icon-grid">
                <button
                  v-for="icon in iconOptions"
                  :key="icon.value"
                  class="icon-item"
                  :class="{ active: categoryIcon === icon.value }"
                  @click="categoryIcon = icon.value"
                >{{ icon.label }}</button>
              </div>
            </div>

            <div class="form-group">
              <label>选择颜色</label>
              <div class="color-grid">
                <button
                  v-for="color in colorOptions"
                  :key="color"
                  class="color-item"
                  :class="{ active: categoryColor === color }"
                  :style="{ background: color }"
                  @click="categoryColor = color"
                >
                  <span v-if="categoryColor === color" class="check">✓</span>
                </button>
              </div>
            </div>

            <div class="preview-row">
              <span class="preview-label">预览：</span>
              <div class="preview-category" :style="{ borderColor: categoryColor, background: `${categoryColor}15` }">
                <span class="preview-icon">{{ iconOptions.find(i => i.value === categoryIcon)?.label || '⭐' }}</span>
                <span class="preview-name" :style="{ color: categoryColor }">{{ categoryName || '分类名称' }}</span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="handleCancel">取消</button>
            <button class="btn-confirm" :disabled="!categoryName.trim()" @click="handleConfirm">确认添加</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: $spacing-md;
}

.modal-content {
  @include glass-card(0.95, 24px);
  width: 100%;
  max-width: 440px;
  max-height: 90vh;
  overflow-y: auto;
  
  &:hover {
    transform: none;
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: $spacing-lg;
  
  h3 {
    font-size: $font-size-xl;
    font-weight: 600;
    color: $gray-800;
  }
}

.close-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba($gray-300, 0.4);
  color: $gray-600;
  font-size: 16px;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($danger, 0.15);
    color: $danger;
  }
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  
  label {
    font-size: $font-size-sm;
    font-weight: 500;
    color: $gray-600;
  }
}

.anime-input {
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba($gray-300, 0.8);
  border-radius: $border-radius;
  font-size: $font-size-base;
  transition: $transition-fast;
  
  &:focus {
    outline: none;
    border-color: $sakura;
    box-shadow: 0 0 0 3px rgba($sakura, 0.12);
  }
}

.icon-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: $spacing-sm;
}

.icon-item {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid transparent;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.9);
    transform: scale(1.1);
  }
  
  &.active {
    border-color: $sakura;
    background: rgba($sakura-light, 0.2);
    transform: scale(1.1);
  }
}

.color-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: $spacing-sm;
}

.color-item {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 3px solid transparent;
  cursor: pointer;
  transition: $transition-base;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    transform: scale(1.15);
  }
  
  &.active {
    border-color: $gray-800;
    transform: scale(1.15);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }
  
  .check {
    color: white;
    font-size: 14px;
    font-weight: 700;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  }
}

.preview-row {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-md;
  background: rgba($gray-100, 0.5);
  border-radius: $border-radius;
}

.preview-label {
  font-size: $font-size-sm;
  color: $gray-500;
  white-space: nowrap;
}

.preview-category {
  display: inline-flex;
  align-items: center;
  gap: $spacing-sm;
  padding: 6px $spacing-md;
  border: 2px solid;
  border-radius: $border-radius;
  
  .preview-icon {
    font-size: 18px;
  }
  
  .preview-name {
    font-weight: 500;
    font-size: $font-size-base;
  }
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
  margin-top: $spacing-lg;
  padding-top: $spacing-md;
  border-top: 1px solid rgba($gray-200, 0.6);
}

.btn-cancel {
  padding: $spacing-sm $spacing-lg;
  background: rgba(255, 255, 255, 0.6);
  border-radius: $border-radius;
  color: $gray-600;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.85);
  }
}

.btn-confirm {
  padding: $spacing-sm $spacing-lg;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border-radius: $border-radius;
  color: white;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-base;
  box-shadow: 0 4px 12px rgba($sakura, 0.3);
  
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba($sakura, 0.4);
  }
  
  &:active:not(:disabled) {
    transform: translateY(0);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  
  .modal-content {
    transform: scale(0.92) translateY(20px);
  }
}
</style>
