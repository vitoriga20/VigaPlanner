<script setup lang="ts">
defineProps<{
  type?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    class="anime-btn"
    :class="[type, { disabled }]"
    :disabled="disabled"
    @click="$emit('click')"
  >
    <slot></slot>
  </button>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.anime-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-sm $spacing-md;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border: none;
  border-radius: $border-radius;
  color: $white;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-base;
  box-shadow: 0 4px 12px rgba($sakura, 0.3);
  
  &:hover:not(.disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba($sakura, 0.4);
  }
  
  &:active:not(.disabled) {
    transform: translateY(0);
  }
  
  &.secondary {
    background: rgba(255, 255, 255, 0.6);
    color: $gray-700;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
    
    &:hover:not(.disabled) {
      background: rgba(255, 255, 255, 0.8);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
    }
  }
  
  &.danger {
    background: linear-gradient(135deg, #ff8a8a, #dc3545);
    box-shadow: 0 4px 12px rgba(#dc3545, 0.3);
    
    &:hover:not(.disabled) {
      box-shadow: 0 6px 16px rgba(#dc3545, 0.4);
    }
  }
  
  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>
