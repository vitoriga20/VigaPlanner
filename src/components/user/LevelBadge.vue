<script setup lang="ts">
import { computed } from 'vue'
import { LEVEL_THRESHOLDS } from '@/utils/points'

const props = defineProps<{
  level: number
}>()

const levelInfo = computed(() => 
  LEVEL_THRESHOLDS.find(l => l.level === props.level) || LEVEL_THRESHOLDS[0]
)

const nextLevel = computed(() => 
  LEVEL_THRESHOLDS.find(l => l.level === props.level + 1)
)

const progress = computed(() => {
  if (!nextLevel.value) return 100
  const currentThreshold = levelInfo.value.points
  const nextThreshold = nextLevel.value.points
  return Math.min(100, Math.round((currentThreshold / nextThreshold) * 100))
})
</script>

<template>
  <div class="level-badge">
    <div class="badge-icon">
      <span class="level-number">{{ level }}</span>
    </div>
    <div class="badge-info">
      <span class="level-title">{{ levelInfo.title }}</span>
      <div v-if="nextLevel" class="level-progress">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
        </div>
        <span class="progress-text">距离下一级: {{ nextLevel.points - levelInfo.points }}分</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.level-badge {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-md;
  background: linear-gradient(135deg, rgba($sakura-light, 0.3), rgba($sakura, 0.2));
  border-radius: $border-radius;
}

.badge-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, $sakura-light, $sakura);
  border-radius: 50%;
  box-shadow: 0 4px 12px rgba($sakura, 0.3);
}

.level-number {
  font-size: 20px;
  font-weight: 700;
  color: white;
}

.badge-info {
  flex: 1;
}

.level-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
}

.level-progress {
  margin-top: $spacing-xs;
}

.progress-bar {
  height: 6px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, $sakura-light, $sakura);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: $font-size-xs;
  color: $gray-500;
  margin-top: $spacing-xs;
  display: block;
}
</style>
