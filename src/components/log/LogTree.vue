<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLogStore } from '@/stores/log'
import { formatDate } from '@/utils/date'
import type { TimeLog } from '@/types'
import AppIcon from '@/components/common/AppIcon.vue'

const logStore = useLogStore()

const emit = defineEmits<{
  select: [log: TimeLog]
  create: [date: string]
}>()

const searchQuery = ref('')

interface TreeNode {
  type: 'year' | 'month' | 'day'
  label: string
  value: string
  children?: TreeNode[]
  log?: TimeLog
}

const treeData = computed(() => {
  const years: Map<string, TreeNode> = new Map()
  const query = searchQuery.value.trim().toLowerCase()

  logStore.logs.forEach(log => {
    if (query) {
      const hasMatch = log.entries.some(entry =>
        entry.startTime.includes(query) ||
        entry.endTime?.includes(query) ||
        entry.content.toLowerCase().includes(query)
      )
      if (!hasMatch) return
    }

    const date = new Date(log.date)
    const year = date.getFullYear().toString()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')

    if (!years.has(year)) {
      years.set(year, {
        type: 'year',
        label: `${year}年`,
        value: year,
        children: []
      })
    }

    const yearNode = years.get(year)!
    let monthNode = yearNode.children?.find(m => m.value === month)

    if (!monthNode) {
      monthNode = {
        type: 'month',
        label: `${month}月`,
        value: month,
        children: []
      }
      yearNode.children?.push(monthNode)
    }

    const isToday = log.date === formatDate(new Date())
    monthNode.children?.push({
      type: 'day',
      label: `${log.date}${isToday ? ' (今天)' : ''}`,
      value: log.date,
      log
    })
  })

  return Array.from(years.values()).sort((a, b) => b.value.localeCompare(a.value))
})

const expandedYears = ref<Set<string>>(new Set())
const expandedMonths = ref<Set<string>>(new Set())

const toggleYear = (year: string) => {
  if (expandedYears.value.has(year)) {
    expandedYears.value.delete(year)
  } else {
    expandedYears.value.add(year)
  }
}

const toggleMonth = (monthKey: string) => {
  if (expandedMonths.value.has(monthKey)) {
    expandedMonths.value.delete(monthKey)
  } else {
    expandedMonths.value.add(monthKey)
  }
}

const handleDayClick = (node: TreeNode) => {
  if (node.log) {
    emit('select', node.log)
  }
}
</script>

<template>
  <div class="log-tree">
    <div v-if="treeData.length === 0 && searchQuery" class="no-results">
      未找到匹配的日志
    </div>

    <div v-for="yearNode in treeData" :key="yearNode.value" class="tree-level">
      <div
        class="tree-item year-item"
        @click="toggleYear(yearNode.value)"
      >
        <AppIcon :name="expandedYears.has(yearNode.value) ? 'collapse' : 'expand'" :size="10" class="expand-icon" />
        <span class="item-label">{{ yearNode.label }}</span>
      </div>

      <div v-if="expandedYears.has(yearNode.value)" class="tree-children">
        <div v-for="monthNode in yearNode.children" :key="monthNode.value" class="tree-level">
          <div
            class="tree-item month-item"
            @click="toggleMonth(`${yearNode.value}-${monthNode.value}`)"
          >
            <AppIcon :name="expandedMonths.has(`${yearNode.value}-${monthNode.value}`) ? 'collapse' : 'expand'" :size="10" class="expand-icon" />
            <span class="item-label">{{ monthNode.label }}</span>
          </div>

          <div v-if="expandedMonths.has(`${yearNode.value}-${monthNode.value}`)" class="tree-children">
            <div
              v-for="dayNode in monthNode.children"
              :key="dayNode.value"
              class="tree-item day-item"
              :class="{ today: dayNode.label.includes('今天') }"
              @click="handleDayClick(dayNode)"
            >
              <AppIcon name="file" :size="14" class="day-icon" />
              <span class="item-label">{{ dayNode.label }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-tree {
  padding: $spacing-sm;
}

.no-results {
  text-align: center;
  color: $gray-400;
  padding: $spacing-md;
  font-size: $font-size-sm;
}

.tree-level {
  margin-bottom: $spacing-xs;
}

.tree-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;

  &:hover {
    background: rgba($sakura, 0.1);
  }
}

.expand-icon {
  width: 16px;
  color: $gray-500;
  font-size: 10px;
}

.item-label {
  color: $gray-700;
}

.year-item {
  font-weight: 600;
}

.month-item {
  margin-left: $spacing-md;
  font-weight: 500;
}

.day-item {
  margin-left: $spacing-xl;

  &.today {
    background: rgba($sakura, 0.15);
    color: $sakura;
  }
}

.day-icon {
  font-size: 14px;
}

.tree-children {
  margin-left: $spacing-sm;
}
</style>
