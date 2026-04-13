<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LogEntry } from '@/types'

const props = defineProps<{
  entry: LogEntry
  isNew?: boolean
  isSearchMatch?: boolean
  hiddenCount?: number
}>()

const emit = defineEmits<{
  toggleCollapse: [entry: LogEntry]
  createPeriod: [entry: LogEntry]
  deleteEntry: [entry: LogEntry]
  editTime: [entry: LogEntry, field: 'startTime' | 'endTime', newValue: string]
  editContent: [entry: LogEntry]
}>()

const isEditingTime = ref(false)
const editingField = ref<'startTime' | 'endTime'>('startTime')
const editTimeValue = ref('')
const isEditingContent = ref(false)
const editContentValue = ref('')

const timeClass = computed(() => {
  if (props.entry.isPeriodStart) return 'period-start'
  if (props.entry.type === 'period') return 'period-end'
  return 'point'
})

const displayTime = computed(() => {
  if (props.entry.type === 'period' && !props.entry.isPeriodStart) {
    return `${props.entry.startTime} - ${props.entry.endTime}`
  }
  return props.entry.startTime
})

const handleTimeClick = (field: 'startTime' | 'endTime') => {
  editingField.value = field
  editTimeValue.value = props.entry[field]
  isEditingTime.value = true
}

const saveTime = () => {
  if (editTimeValue.value && editTimeValue.value !== props.entry[editingField.value]) {
    emit('editTime', props.entry, editingField.value, editTimeValue.value)
  }
  isEditingTime.value = false
}

const handleContentClick = () => {
  editContentValue.value = props.entry.content
  isEditingContent.value = true
}

const saveContent = () => {
  emit('editContent', props.entry)
  isEditingContent.value = false
}

const handleContentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    saveContent()
  } else if (e.key === 'Escape') {
    isEditingContent.value = false
  }
}
</script>

<template>
  <div
    class="log-entry-item"
    :class="[
      `level-${entry.level}`,
      {
        'period-start': entry.isPeriodStart,
        'is-new': isNew,
        'is-highlighted': isSearchMatch
      }
    ]"
  >
    <button
      v-if="entry.isPeriodStart"
      class="collapse-btn"
      @click="emit('toggleCollapse', entry)"
    >
      {{ entry.collapsed ? '▶' : '▼' }}
      <span v-if="entry.collapsed && hiddenCount" class="count">[+{{ hiddenCount }}]</span>
    </button>
    <div v-else class="line"></div>

    <div class="time" :class="timeClass">
      <template v-if="entry.type === 'period' && !entry.isPeriodStart">
        <template v-if="!isEditingTime">
          <span class="time-value" @click="handleTimeClick('startTime')">{{ entry.startTime }}</span>
          <span class="time-separator">-</span>
          <span class="time-value" @click="handleTimeClick('endTime')">{{ entry.endTime }}</span>
        </template>
        <template v-else>
          <input
            v-model="editTimeValue"
            type="time"
            class="time-edit-input"
            @blur="saveTime"
            @keydown.enter="saveTime"
            @keydown.escape="isEditingTime = false"
            autofocus
          />
        </template>
      </template>
      <template v-else>
        <template v-if="!isEditingTime">
          <span class="time-value" @click="handleTimeClick('startTime')">{{ entry.startTime }}</span>
        </template>
        <input
          v-else
          v-model="editTimeValue"
          type="time"
          class="time-edit-input"
          @blur="saveTime"
          @keydown.enter="saveTime"
          @keydown.escape="isEditingTime = false"
          autofocus
        />
      </template>
    </div>

    <div
      class="content"
      :class="{ 'is-empty': !entry.content }"
      @dblclick="handleContentClick"
    >
      <template v-if="!isEditingContent">
        {{ entry.content || '（点击编辑）' }}
      </template>
      <input
        v-else
        v-model="editContentValue"
        class="content-edit-input"
        @blur="saveContent"
        @keydown="handleContentKeydown"
        autofocus
      />
    </div>

    <div class="actions">
      <button
        v-if="entry.level < 2 && !entry.collapsed"
        class="create-btn"
        @click="emit('createPeriod', entry)"
      >创建段</button>
      <button class="delete-btn" @click="emit('deleteEntry', entry)">×</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-entry-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  border-radius: $border-radius-sm;
  transition: $transition-fast;

  &.level-0 {
    background: rgba(255, 255, 255, 0.6);
  }

  &.level-1 {
    background: rgba($sakura-light, 0.3);
    margin-left: 20px;
  }

  &.level-2 {
    background: rgba($sakura-light, 0.5);
    margin-left: 40px;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.8);
  }

  &.is-new {
    animation: slideIn 0.3s ease-out;
    background: rgba($sakura, 0.15) !important;
    transition: background 1s ease;
  }

  &.is-highlighted {
    box-shadow: 0 0 0 2px $sakura;
    animation: pulse 1.5s ease-in-out infinite;
  }
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 2px rgba($sakura, 0.5); }
  50% { box-shadow: 0 0 0 4px rgba($sakura, 0.3); }
}

.collapse-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: $font-size-sm;
  color: $sakura-dark;
  padding: 2px 4px;
  border-radius: $border-radius-sm;

  &:hover {
    background: rgba($sakura, 0.1);
  }

  .count {
    font-size: $font-size-xs;
    color: $gray-500;
  }
}

.line {
  width: 2px;
  height: 16px;
  background: linear-gradient(to bottom, rgba($sakura, 0.6), rgba($sakura, 0.2));
  flex-shrink: 0;
}

.time {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 80px;
  font-size: $font-size-sm;
  flex-shrink: 0;

  &.period-start {
    color: $sakura-dark;
    font-weight: 600;
  }

  &.period-end {
    color: $sakura;
  }

  &.point {
    color: $gray-600;
  }
}

.time-value {
  cursor: pointer;
  padding: 1px 4px;
  border-radius: 4px;

  &:hover {
    background: rgba($sakura, 0.1);
  }
}

.time-separator {
  color: $gray-400;
}

.time-edit-input {
  padding: 2px 4px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid $sakura;
  border-radius: 4px;
  font-size: $font-size-sm;
  color: $gray-800;
  outline: none;
  width: 70px;
}

.content {
  flex: 1;
  color: $gray-700;
  font-size: $font-size-base;
  cursor: default;
  min-width: 0;
  word-break: break-word;

  &.is-empty {
    color: $gray-400;
    font-style: italic;
  }
}

.content-edit-input {
  width: 100%;
  border: none;
  border-bottom: 1px solid $sakura;
  background: transparent;
  outline: none;
  font-size: $font-size-base;
  color: $gray-800;
  padding: 2px 0;
}

.actions {
  display: flex;
  gap: $spacing-xs;
  opacity: 0;
  transition: $transition-fast;
  flex-shrink: 0;

  .log-entry-item:hover & {
    opacity: 1;
  }
}

.create-btn {
  padding: 2px 8px;
  background: rgba($sakura, 0.15);
  border: 1px solid rgba($sakura, 0.3);
  border-radius: $border-radius-sm;
  color: $sakura-dark;
  font-size: $font-size-xs;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($sakura, 0.25);
  }
}

.delete-btn {
  width: 22px;
  height: 22px;
  background: rgba($danger, 0.1);
  border: none;
  border-radius: 50%;
  color: $danger;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: $transition-fast;

  &:hover {
    background: rgba($danger, 0.2);
  }
}
</style>
