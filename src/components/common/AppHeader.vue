<script setup lang="ts">
import { useUserStore } from '@/stores/user'
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const userStore = useUserStore()
const user = computed(() => userStore.user)
</script>

<template>
  <header class="app-header">
    <div class="header-left">
      <h1 class="app-title">
        <AppIcon name="sakura" :size="24" class="title-icon" />
        VigaPlanner
      </h1>
    </div>
    <div class="header-right">
      <div v-if="user" class="user-info">
        <span class="user-level">Lv.{{ user.level }}</span>
        <span class="user-points">{{ user.points.toFixed(2) }} 积分</span>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  padding: 0 $spacing-lg;
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.6);
}

.app-title {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $sakura;
  margin: 0;
  display: flex;
  align-items: center;
  gap: $spacing-xs;
}

.title-icon {
  flex-shrink: 0;
}

.user-info {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.user-level {
  padding: $spacing-xs $spacing-sm;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  color: white;
  border-radius: $border-radius-sm;
  font-size: $font-size-sm;
  font-weight: 500;
}

.user-points {
  color: $gray-600;
  font-size: $font-size-sm;
}
</style>
