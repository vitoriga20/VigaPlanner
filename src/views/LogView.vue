<script setup lang="ts">
import { ref } from 'vue'
import { useLogStore } from '@/stores/log'
import { formatDate } from '@/utils/date'
import type { TimeLog } from '@/types'
import AnimeCard from '@/components/common/AnimeCard.vue'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import LogTree from '@/components/log/LogTree.vue'
import LogEditor from '@/components/log/LogEditor.vue'

const logStore = useLogStore()

const selectedLog = ref<TimeLog | null>(null)
const showEditor = ref(false)
const searchQuery = ref('')

const handleLogSelect = (log: TimeLog) => {
  selectedLog.value = log
  showEditor.value = true
}

const handleCreateToday = () => {
  const today = formatDate(new Date())
  const existingLog = logStore.getLogByDate(today)

  if (existingLog) {
    selectedLog.value = existingLog
  } else {
    selectedLog.value = logStore.createLog(today)
  }
  showEditor.value = true
}

const handleEditorClose = () => {
  showEditor.value = false
  selectedLog.value = null
}

const handleEditorSave = () => {
  showEditor.value = false
  selectedLog.value = null
}
</script>

<template>
  <div class="log-view">
    <div class="view-header">
      <h1 class="view-title">
        <AppIcon name="log" :size="24" class="title-icon" />
        时间日志
      </h1>
      <div class="header-actions">
        <AnimeButton @click="handleCreateToday">+ 今日日志</AnimeButton>
      </div>
    </div>

    <div class="log-content">
      <div class="log-sidebar">
        <AnimeCard>
          <div class="search-box">
            <div class="search-input-wrapper">
              <AppIcon name="search" :size="16" class="search-icon" />
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                placeholder="搜索时间和内容..."
              />
            </div>
          </div>
          <LogTree @select="handleLogSelect" @create="handleCreateToday" />
        </AnimeCard>
      </div>

      <div class="log-main">
        <AnimeCard v-if="!showEditor" class="empty-state">
          <div class="empty-content">
            <AppIcon name="log" :size="48" class="empty-icon" />
            <h3 class="empty-title">选择或创建日志</h3>
            <p class="empty-desc">从左侧选择日期查看日志，或创建今日日志</p>
          </div>
        </AnimeCard>

        <LogEditor
          v-else-if="selectedLog"
          :log="selectedLog"
          @save="handleEditorSave"
          @close="handleEditorClose"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.view-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-lg;
}

.view-title {
  font-size: 24px;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.title-icon {
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  gap: $spacing-sm;
}

.log-content {
  flex: 1;
  display: flex;
  gap: $spacing-lg;
  overflow: hidden;
}

.log-sidebar {
  width: 280px;
  flex-shrink: 0;
  overflow-y: auto;
}

.search-box {
  padding: $spacing-md;
  border-bottom: 1px solid rgba(255, 255, 255, 0.3);
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: $border-radius;

  &:focus-within {
    border-color: $sakura;
  }
}

.search-icon {
  flex-shrink: 0;
  color: $gray-500;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: $font-size-base;
  color: $gray-800;

  &::placeholder {
    color: $gray-500;
  }
}

.log-main {
  flex: 1;
  overflow-y: auto;
}

.empty-state {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-content {
  text-align: center;
}

.empty-icon {
  color: $sakura;
  margin-bottom: $spacing-md;
}

.empty-title {
  font-size: $font-size-lg;
  font-weight: 500;
  color: $gray-700;
  margin: 0 0 $spacing-sm;
}

.empty-desc {
  font-size: $font-size-base;
  color: $gray-500;
  margin: 0;
}
</style>
