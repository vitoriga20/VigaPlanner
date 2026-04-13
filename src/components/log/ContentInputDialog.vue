<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import AnimeButton from '@/components/common/AnimeButton.vue'

const props = defineProps<{
  title?: string
  placeholder?: string
  allowEmpty?: boolean
}>()

const emit = defineEmits<{
  confirm: [content: string]
  cancel: []
}>()

const inputValue = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  await nextTick()
  inputRef.value?.focus()
})

const handleConfirm = () => {
  if (!props.allowEmpty && !inputValue.value.trim()) return
  emit('confirm', inputValue.value.trim())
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
      <h3 class="dialog-title">{{ title || '输入内容' }}</h3>
      <input
        ref="inputRef"
        v-model="inputValue"
        class="dialog-input"
        :placeholder="placeholder || '输入内容（可选）...'"
        @keydown="handleKeydown"
      />
      <div class="dialog-actions">
        <AnimeButton type="secondary" @click="emit('cancel')">取消</AnimeButton>
        <AnimeButton @click="handleConfirm">确定</AnimeButton>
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
  min-width: 360px;
  box-shadow: $shadow-lg;
}

.dialog-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-md;
}

.dialog-input {
  width: 100%;
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius-sm;
  font-size: $font-size-base;
  color: $gray-800;
  margin-bottom: $spacing-md;
  box-sizing: border-box;

  &:focus {
    outline: none;
    border-color: $sakura;
  }

  &::placeholder {
    color: $gray-400;
  }
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
}
</style>
