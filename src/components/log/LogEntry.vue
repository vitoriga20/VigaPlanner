<script setup lang="ts">
import type { LogEntry } from '@/types'
import AppIcon from '@/components/common/AppIcon.vue'

defineProps<{
  entry: LogEntry
}>()

defineEmits<{
  edit: [entry: LogEntry]
  delete: [id: string]
}>()
</script>

<template>
  <div class="log-entry">
    <div class="entry-time">
      <span v-if="entry.type === 'point'" class="time-point">{{ entry.startTime }}</span>
      <div v-else class="time-period">
        <span>{{ entry.startTime }}</span>
        <span class="arrow">↓</span>
        <span>{{ entry.endTime }}</span>
      </div>
    </div>
    <div class="entry-content">
      <p class="content-text">{{ entry.content }}</p>
      <div v-if="entry.tags.length" class="entry-tags">
        <span v-for="tag in entry.tags" :key="tag" class="tag">{{ tag }}</span>
      </div>
    </div>
    <div class="entry-actions">
      <button class="action-btn" @click="$emit('edit', entry)">
        <AppIcon name="edit" :size="14" />
      </button>
      <button class="action-btn" @click="$emit('delete', entry.id)">
        <AppIcon name="trash" :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-entry {
  display: flex;
  gap: $spacing-md;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border-radius: $border-radius;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.6);
  }
}

.entry-time {
  min-width: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: $font-size-sm;
  color: $gray-600;
}

.time-point {
  font-weight: 500;
}

.time-period {
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .arrow {
    font-size: 10px;
    color: $gray-400;
  }
}

.entry-content {
  flex: 1;
}

.content-text {
  margin: 0 0 $spacing-xs;
  color: $gray-700;
}

.entry-tags {
  display: flex;
  gap: $spacing-xs;
}

.tag {
  padding: 2px $spacing-xs;
  background: rgba($sakura, 0.2);
  border-radius: $border-radius-sm;
  font-size: $font-size-xs;
  color: $sakura;
}

.entry-actions {
  display: flex;
  gap: $spacing-xs;
  opacity: 0;
  transition: $transition-fast;
  
  .log-entry:hover & {
    opacity: 1;
  }
}

.action-btn {
  width: 28px;
  height: 28px;
  background: rgba(255, 255, 255, 0.6);
  border: none;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba(255, 255, 255, 0.8);
  }
}
</style>
