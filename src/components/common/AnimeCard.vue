<script setup lang="ts">
defineProps<{
  title?: string
}>()
</script>

<template>
  <div class="anime-card">
    <div v-if="title" class="card-header">
      <h3 class="card-title">{{ title }}</h3>
    </div>
    <div class="card-content">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.anime-card {
  @include glass-card;
  overflow: hidden;
}

.card-header {
  padding: $spacing-md;
  border-bottom: 1px solid rgba(255, 255, 255, 0.3);
}

.card-title {
  margin: 0;
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
}

.card-content {
  padding: $spacing-md;
}
</style>
