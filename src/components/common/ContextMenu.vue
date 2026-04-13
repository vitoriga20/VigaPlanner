<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

export interface MenuItem {
  action: string
  label: string
  icon: string
  danger?: boolean
}

const props = defineProps<{
  x: number
  y: number
  items: MenuItem[]
}>()

const emit = defineEmits<{
  click: [action: string]
  close: []
}>()

const menuRef = ref<HTMLElement | null>(null)

function handleClick(item: MenuItem) {
  emit('click', item.action)
  emit('close')
}

function handleClickOutside(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    emit('close')
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div 
    ref="menuRef"
    class="context-menu"
    :style="{ left: x + 'px', top: y + 'px' }"
  >
    <div 
      v-for="item in items" 
      :key="item.action" 
      class="menu-item"
      :class="{ danger: item.danger }"
      @click="handleClick(item)"
    >
      <span class="menu-icon">{{ item.icon }}</span>
      <span class="menu-label">{{ item.label }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.context-menu {
  position: fixed;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  border: 1px solid rgba($gray-300, 0.6);
  border-radius: $border-radius;
  box-shadow: $shadow-lg;
  padding: $spacing-xs;
  min-width: 160px;
  animation: fadeIn 0.15s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.menu-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($sakura-light, 0.2);
  }
  
  &.danger {
    color: $danger;
    
    &:hover {
      background: rgba($danger, 0.1);
    }
  }
}

.menu-icon {
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.menu-label {
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-700;
  
  .danger & {
    color: $danger;
  }
}
</style>
