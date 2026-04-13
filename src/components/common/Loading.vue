<script setup lang="ts">
defineProps<{
  text?: string
}>()
</script>

<template>
  <div class="loading-container">
    <div class="loading-spinner">
      <div class="petal" v-for="i in 5" :key="i"></div>
    </div>
    <p v-if="text" class="loading-text">{{ text }}</p>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: $spacing-xl;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  position: relative;
  animation: rotate 2s linear infinite;
}

.petal {
  position: absolute;
  width: 12px;
  height: 12px;
  background: $sakura;
  border-radius: 50% 50% 50% 0;
  
  @for $i from 1 through 5 {
    &:nth-child(#{$i}) {
      transform: rotate(#{$i * 72deg}) translateX(14px);
      animation: fade 1.5s ease-in-out infinite;
      animation-delay: #{$i * 0.15}s;
    }
  }
}

.loading-text {
  margin-top: $spacing-md;
  color: $gray-600;
  font-size: $font-size-sm;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes fade {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
</style>
