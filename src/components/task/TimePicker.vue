<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: string
  label?: string
  disabled?: boolean
}>(), {
  modelValue: () => '09:00',
  label: '',
  disabled: false
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))

const hourRef = ref<HTMLElement | null>(null)
const minuteRef = ref<HTMLElement | null>(null)

const currentHour = ref('')
const currentMinute = ref('')

const displayValue = computed(() => {
  return `${currentHour.value}:${currentMinute.value}`
})

function parseValue(val: string) {
  const parts = val.split(':')
  if (parts.length >= 2) {
    currentHour.value = parts[0].padStart(2, '0')
    currentMinute.value = parts[1].padStart(2, '0')
  } else {
    const now = new Date()
    currentHour.value = String(now.getHours()).padStart(2, '0')
    currentMinute.value = String(now.getMinutes()).padStart(2, '0')
  }
}

function scrollToItem(container: HTMLElement | null, value: string) {
  if (!container) return
  const items = container.querySelectorAll('.scroll-item')
  items.forEach((item) => {
    if ((item as HTMLElement).dataset.value === value) {
      item.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    }
  })
}

function syncScroll() {
  nextTick(() => {
    scrollToItem(hourRef.value, currentHour.value)
    scrollToItem(minuteRef.value, currentMinute.value)
  })
}

function handleScrollHour(e: Event) {
  const target = e.target as HTMLElement
  const scrollTop = target.scrollTop
  const itemHeight = 40
  const index = Math.round(scrollTop / itemHeight)
  const clampedIndex = Math.max(0, Math.min(index, hours.length - 1))
  currentHour.value = hours[clampedIndex]
  emitUpdate()
}

function handleScrollMinute(e: Event) {
  const target = e.target as HTMLElement
  const scrollTop = target.scrollTop
  const itemHeight = 40
  const index = Math.round(scrollTop / itemHeight)
  const clampedIndex = Math.max(0, Math.min(index, minutes.length - 1))
  currentMinute.value = minutes[clampedIndex]
  emitUpdate()
}

function emitUpdate() {
  emit('update:modelValue', displayValue.value)
}

watch(() => props.modelValue, (val) => {
  parseValue(val || '09:00')
  syncScroll()
}, { immediate: true })

onMounted(() => {
  parseValue(props.modelValue || '09:00')
  syncScroll()
})
</script>

<template>
  <div class="time-picker" :class="{ disabled }">
    <label v-if="label" class="time-label">{{ label }}</label>
    <div class="picker-body">
      <div class="scroll-column" ref="hourRef" @scroll="handleScrollHour">
        <div class="scroll-padding"></div>
        <div
          v-for="h in hours"
          :key="h"
          class="scroll-item"
          :class="{ active: h === currentHour }"
          :data-value="h"
        >{{ h }}</div>
        <div class="scroll-padding"></div>
      </div>
      <span class="separator">:</span>
      <div class="scroll-column" ref="minuteRef" @scroll="handleScrollMinute">
        <div class="scroll-padding"></div>
        <div
          v-for="m in minutes"
          :key="m"
          class="scroll-item"
          :class="{ active: m === currentMinute }"
          :data-value="m"
        >{{ m }}</div>
        <div class="scroll-padding"></div>
      </div>
    </div>
    <div class="selected-indicator">{{ displayValue }}</div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.time-picker {
  @include glass-card(0.7, 16px);
  padding: $spacing-md;
  min-width: 200px;
  
  &.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
}

.time-label {
  display: block;
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-600;
  margin-bottom: $spacing-sm;
}

.picker-body {
  display: flex;
  align-items: center;
  gap: 4px;
}

.scroll-column {
  flex: 1;
  height: 200px;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  position: relative;
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    black 30%,
    black 70%,
    transparent 100%
  );
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    black 30%,
    black 70%,
    transparent 100%
  );
  
  &::-webkit-scrollbar {
    display: none;
  }
}

.scroll-padding {
  height: 80px;
  pointer-events: none;
}

.scroll-item {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: $font-size-lg;
  color: $gray-500;
  cursor: pointer;
  scroll-snap-align: center;
  transition: $transition-fast;
  border-radius: $border-radius-sm;
  user-select: none;
  
  &:hover {
    color: $sakura-dark;
    background: rgba($sakura-light, 0.15);
  }
  
  &.active {
    color: $sakura-dark;
    font-weight: 700;
    font-size: $font-size-xl;
    background: rgba($sakura-light, 0.25);
  }
}

.separator {
  font-size: $font-size-xl;
  font-weight: 700;
  color: $sakura;
  padding: 0 4px;
}

.selected-indicator {
  margin-top: $spacing-sm;
  text-align: center;
  font-size: $font-size-sm;
  font-weight: 600;
  color: $sakura-dark;
  background: rgba($sakura-light, 0.15);
  padding: 6px $spacing-md;
  border-radius: $border-radius-sm;
}

@media (max-width: 480px) {
  .time-picker {
    min-width: 160px;
    padding: $spacing-sm;
  }
  
  .scroll-column {
    height: 160px;
  }
  
  .scroll-item {
    height: 36px;
    font-size: $font-size-base;
    
    &.active {
      font-size: $font-size-lg;
    }
  }
}
</style>
