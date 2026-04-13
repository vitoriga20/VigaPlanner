<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
  avatar: string
  size?: 'sm' | 'md' | 'lg'
}>()

const emit = defineEmits<{
  change: [avatar: string]
}>()

const showPicker = ref(false)

const avatars = ['🌸', '🌺', '🌻', '🌹', '🌷', '🍀', '🌙', '⭐', '🌈', '🦋']

const sizeClass = computed(() => `size-${props.size || 'md'}`)

const selectAvatar = (avatar: string) => {
  emit('change', avatar)
  showPicker.value = false
}
</script>

<template>
  <div class="user-avatar" :class="sizeClass">
    <div class="avatar-display" @click="showPicker = !showPicker">
      <span class="avatar-emoji">{{ avatar }}</span>
    </div>
    
    <div v-if="showPicker" class="avatar-picker">
      <div class="picker-grid">
        <button 
          v-for="a in avatars" 
          :key="a"
          class="picker-item"
          :class="{ selected: a === avatar }"
          @click="selectAvatar(a)"
        >
          {{ a }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.user-avatar {
  position: relative;
  display: inline-block;
}

.avatar-display {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border-radius: 50%;
  cursor: pointer;
  transition: $transition-base;
  
  &:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 16px rgba($sakura, 0.4);
  }
}

.avatar-emoji {
  font-size: inherit;
}

.size-sm {
  .avatar-display {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }
}

.size-md {
  .avatar-display {
    width: 64px;
    height: 64px;
    font-size: 32px;
  }
}

.size-lg {
  .avatar-display {
    width: 96px;
    height: 96px;
    font-size: 48px;
  }
}

.avatar-picker {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: $spacing-sm;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(16px);
  border-radius: $border-radius;
  box-shadow: $shadow-lg;
  z-index: 100;
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: $spacing-sm;
}

.picker-item {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid transparent;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($sakura, 0.1);
  }
  
  &.selected {
    border-color: $sakura;
    background: rgba($sakura, 0.2);
  }
}
</style>
