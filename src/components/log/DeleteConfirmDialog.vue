<script setup lang="ts">
import AnimeButton from '@/components/common/AnimeButton.vue'

defineProps<{
  content: string
  childCount: number
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <div class="dialog-overlay" @click.self="emit('cancel')">
    <div class="dialog-box">
      <h3 class="dialog-title">确认删除</h3>
      <p class="dialog-message">
        确定要删除「{{ content }}」吗？
      </p>
      <p v-if="childCount > 0" class="dialog-warning">
        将同时删除 {{ childCount }} 个子条目
      </p>
      <div class="dialog-actions">
        <AnimeButton type="secondary" @click="emit('cancel')">取消</AnimeButton>
        <AnimeButton type="danger" @click="emit('confirm')">删除</AnimeButton>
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
  min-width: 320px;
  box-shadow: $shadow-lg;
}

.dialog-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-md;
}

.dialog-message {
  font-size: $font-size-base;
  color: $gray-700;
  margin: 0 0 $spacing-sm;
}

.dialog-warning {
  font-size: $font-size-sm;
  color: $danger;
  margin: 0 0 $spacing-md;
  font-weight: 500;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-sm;
}
</style>
