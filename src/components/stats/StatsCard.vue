<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue'

defineProps<{
  title: string
  value: string | number
  icon?: string
  trend?: 'up' | 'down' | 'stable'
  trendValue?: string
}>()
</script>

<template>
  <div class="stats-card">
    <div class="card-icon" v-if="icon">
      <AppIcon :name="icon" :size="32" />
    </div>
    <div class="card-content">
      <h3 class="card-title">{{ title }}</h3>
      <div class="card-value">{{ value }}</div>
      <div v-if="trend" class="card-trend" :class="trend">
        <span class="trend-icon">{{ trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→' }}</span>
        <span class="trend-value">{{ trendValue }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.stats-card {
  display: flex;
  gap: $spacing-md;
  padding: $spacing-lg;
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: $border-radius-lg;
  transition: $transition-base;
  
  &:hover {
    transform: translateY(-4px);
    box-shadow: $shadow;
  }
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  color: $sakura;
}

.card-content {
  flex: 1;
}

.card-title {
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-500;
  margin: 0 0 $spacing-xs;
}

.card-value {
  font-size: 28px;
  font-weight: 700;
  color: $gray-800;
}

.card-trend {
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  margin-top: $spacing-xs;
  font-size: $font-size-sm;
  
  &.up {
    color: $success;
  }
  
  &.down {
    color: $danger;
  }
  
  &.stable {
    color: $gray-500;
  }
}
</style>
