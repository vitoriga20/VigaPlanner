<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import AnimeButton from '@/components/common/AnimeButton.vue'

const props = defineProps<{
  defaultName?: string
}>()

const emit = defineEmits<{
  confirm: [fileName: string]
  cancel: []
}>()

const fileName = ref(props.defaultName || '日志')
const inputRef = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  await nextTick()
  inputRef.value?.focus()
  inputRef.value?.select()
})

const handleConfirm = () => {
  if (!fileName.value.trim()) return
  emit('confirm', fileName.value.trim())
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    handleConfirm()
  } else if (e.key === 'Escape') {
    emit('cancel')
  }
}
</script>

<template>
  <div class="dialog-overlay" @click.self="emit('cancel')">
    <div class="dialog-box">
      <h3 class="dialog-title">导出日志</h3>
      <p class="dialog-desc">将日志导出为 Markdown 文件</p>
      <div class="filename-row">
        <input
          ref="inputRef"
          v-model="fileName"
          class="filename-input"
          placeholder="文件名"
          @keydown="handleKeydown"
        />
        <span class="filename-ext">.md</span>
      </div>
      <div class="dialog-actions">
        <AnimeButton type="secondary" @click="emit('cancel')">取消</AnimeButton>
        <AnimeButton @click="handleConfirm">导出</AnimeButton>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.dialog-box {
  background: rgba(255, 255, 255, 0.95);
  border-radius: $border-radius;
  padding: $spacing-lg;
  min-width: 400px;
  box-shadow: $shadow-lg;
}

.dialog-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-xs;
}

.dialog-desc {
  font-size: $font-size-sm;
  color: $gray-500;
  margin: 0 0 $spacing-md;
}

.filename-row {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-bottom: $spacing-md;
}

.filename-input {
  flex: 1;
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius-sm;
  font-size: $font-size-base;
  color: $gray-800;

  &:focus {
    outline: none;
    border-color: $sakura;
  }
}

.filename-ext {
  color: $gray-500;
  font-size: $font-size-base;
  flex-shrink: 0;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
}
</style>
