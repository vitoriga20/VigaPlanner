<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  progress: number
  size?: number
  strokeWidth?: number
}>()

const size = computed(() => props.size || 120)
const strokeWidth = computed(() => props.strokeWidth || 8)
const radius = computed(() => (size.value - strokeWidth.value) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const offset = computed(() => circumference.value * (1 - props.progress / 100))

const center = computed(() => size.value / 2)
</script>

<template>
  <div class="progress-ring">
    <svg :width="size" :height="size">
      <circle
        class="ring-bg"
        :cx="center"
        :cy="center"
        :r="radius"
        :stroke-width="strokeWidth"
        fill="none"
      />
      <circle
        class="ring-progress"
        :cx="center"
        :cy="center"
        :r="radius"
        :stroke-width="strokeWidth"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="offset"
        fill="none"
        transform="rotate(-90, center, center)"
      />
    </svg>
    <div class="ring-content">
      <span class="progress-value">{{ progress }}%</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.progress-ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ring-bg {
  stroke: rgba(255, 255, 255, 0.6);
}

.ring-progress {
  stroke: $sakura;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.5s ease;
}

.ring-content {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.progress-value {
  font-size: 24px;
  font-weight: 700;
  color: $gray-800;
}
</style>
