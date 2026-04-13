<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useLogStore } from '@/stores/log'
import type { TimeLog, LogEntry } from '@/types'
import { generateUUID } from '@/utils/uuid'
import AnimeButton from '@/components/common/AnimeButton.vue'
import LogEntryItem from '@/components/log/LogEntryItem.vue'
import DeleteConfirmDialog from '@/components/log/DeleteConfirmDialog.vue'
import ContentInputDialog from '@/components/log/ContentInputDialog.vue'
import ExportDialog from '@/components/log/ExportDialog.vue'

const props = defineProps<{
  log: TimeLog
}>()

const emit = defineEmits<{
  save: []
  close: []
}>()

const logStore = useLogStore()

const newContent = ref('')
const newEntryInputRef = ref<HTMLInputElement | null>(null)
const newEntryId = ref<string | null>(null)
const toastMessage = ref('')
const toastTimer = ref<ReturnType<typeof setTimeout> | null>(null)

const showDeleteDialog = ref(false)
const deleteTarget = ref<LogEntry | null>(null)
const deleteChildCount = ref(0)
const deleteIds = ref<Set<string>>(new Set())

const showContentDialog = ref(false)
const contentDialogParent = ref<LogEntry | null>(null)

const showExportDialog = ref(false)

const searchQuery = ref('')
const searchResultIds = ref<string[]>([])

const entries = computed(() => props.log.entries)

const sortedEntries = computed(() => {
  return [...entries.value].sort((a, b) => {
    const timeCompare = a.startTime.localeCompare(b.startTime)
    if (timeCompare !== 0) return timeCompare
    return a.createdAt - b.createdAt
  })
})

const visibleEntries = computed(() => {
  const visible: LogEntry[] = []
  const hiddenParentIds = new Set<string>()

  for (const entry of sortedEntries.value) {
    if (entry.parentId && hiddenParentIds.has(entry.parentId)) continue
    visible.push(entry)
    if (entry.collapsed && entry.isPeriodStart) {
      hiddenParentIds.add(entry.id)
    }
  }

  return visible
})

watch(searchQuery, (query) => {
  if (!query.trim()) {
    searchResultIds.value = []
    return
  }
  searchResultIds.value = logStore.searchEntries(props.log.id, query)
  for (const entryId of searchResultIds.value) {
    const entry = entries.value.find(e => e.id === entryId)
    if (entry?.parentId) {
      expandParent(entry.parentId)
    }
  }
})

function expandParent(parentId: string) {
  const parent = entries.value.find(e => e.id === parentId)
  if (parent && parent.collapsed) {
    parent.collapsed = false
    logStore.setCollapsedState(props.log.id, parentId, false)
  }
  if (parent?.parentId) {
    expandParent(parent.parentId)
  }
}

function formatTime(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0')
  const m = date.getMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
}

function showToast(message: string) {
  toastMessage.value = message
  if (toastTimer.value) clearTimeout(toastTimer.value)
  toastTimer.value = setTimeout(() => {
    toastMessage.value = ''
  }, 2000)
}

function highlightNewEntry(id: string) {
  newEntryId.value = id
  setTimeout(() => {
    newEntryId.value = null
  }, 1500)
}

function addEntry() {
  const now = new Date()
  const timeStr = formatTime(now)

  const entry: LogEntry = {
    id: generateUUID(),
    type: 'point',
    startTime: timeStr,
    endTime: '',
    content: newContent.value.trim(),
    tags: [],
    level: 0,
    isPeriodStart: false,
    collapsed: false,
    createdAt: Date.now()
  }

  logStore.addEntry(props.log.id, entry)
  newContent.value = ''
  highlightNewEntry(entry.id)

  nextTick(() => {
    newEntryInputRef.value?.focus()
  })
}

function handleAddKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    addEntry()
  }
}

function handleCreatePeriod(parentEntry: LogEntry) {
  if (parentEntry.level >= 2) {
    showToast('最多3层嵌套')
    return
  }
  if (parentEntry.collapsed) {
    showToast('请先展开条目')
    return
  }
  contentDialogParent.value = parentEntry
  showContentDialog.value = true
}

function handleContentDialogConfirm(content: string) {
  const parentEntry = contentDialogParent.value
  if (!parentEntry) return

  const endTime = formatTime(new Date())

  if (endTime < parentEntry.startTime) {
    showToast('不支持跨天时间段')
    showContentDialog.value = false
    return
  }

  const newEntry: LogEntry = {
    id: generateUUID(),
    type: 'period',
    startTime: parentEntry.startTime,
    endTime,
    content: content || '',
    tags: [],
    parentId: parentEntry.id,
    level: parentEntry.level + 1,
    isPeriodStart: false,
    collapsed: false,
    createdAt: Date.now()
  }

  logStore.addEntry(props.log.id, newEntry)

  logStore.updateEntry(props.log.id, parentEntry.id, { isPeriodStart: true })

  if (parentEntry.collapsed) {
    logStore.updateEntry(props.log.id, parentEntry.id, { collapsed: false })
    logStore.setCollapsedState(props.log.id, parentEntry.id, false)
  }

  logStore.pushUndoStack({
    type: 'create_period',
    entryId: newEntry.id,
    parentId: parentEntry.id
  })

  highlightNewEntry(newEntry.id)
  showContentDialog.value = false
  showToast('时间段已创建')
}

function handleDeleteEntry(entry: LogEntry) {
  const idsToDelete = new Set<string>()
  const collectIds = (id: string) => {
    idsToDelete.add(id)
    entries.value.forEach(e => {
      if (e.parentId === id) collectIds(e.id)
    })
  }
  collectIds(entry.id)

  deleteIds.value = idsToDelete
  deleteChildCount.value = idsToDelete.size - 1
  deleteTarget.value = entry
  showDeleteDialog.value = true
}

function handleDeleteConfirm() {
  if (!deleteTarget.value) return

  const deletedEntries = entries.value.filter(e => deleteIds.value.has(e.id))
  logStore.pushUndoStack({
    type: 'delete',
    entries: deletedEntries,
    parentId: deleteTarget.value.parentId
  })

  for (const id of deleteIds.value) {
    logStore.deleteEntry(props.log.id, id)
  }

  if (deleteTarget.value.parentId) {
    const stillHasChildren = entries.value.some(e => e.parentId === deleteTarget.value.parentId)
    if (!stillHasChildren) {
      logStore.updateEntry(props.log.id, deleteTarget.value.parentId, { isPeriodStart: false })
    }
  }

  showDeleteDialog.value = false
  deleteTarget.value = null
  showToast('已删除')
}

function handleToggleCollapse(entry: LogEntry) {
  if (!entry.isPeriodStart) return
  const newCollapsed = !entry.collapsed
  logStore.updateEntry(props.log.id, entry.id, { collapsed: newCollapsed })
  logStore.setCollapsedState(props.log.id, entry.id, newCollapsed)
}

function getHiddenCount(entry: LogEntry): number {
  let count = 0
  const children = entries.value.filter(e => e.parentId === entry.id)
  for (const child of children) {
    count++
    if (child.isPeriodStart) {
      count += getHiddenCount(child)
    }
  }
  return count
}

function handleEditTime(entry: LogEntry, field: 'startTime' | 'endTime', newTime: string) {
  if (!newTime || newTime === entry[field]) return

  if (field === 'startTime') {
    if (entry.parentId) {
      const parent = entries.value.find(e => e.id === entry.parentId)
      if (parent && newTime <= parent.startTime) {
        showToast('不能早于父条目')
        return
      }
    }
    const children = entries.value.filter(e => e.parentId === entry.id)
    for (const child of children) {
      if (newTime >= child.startTime) {
        showToast('不能晚于子条目')
        return
      }
    }
  } else {
    if (newTime < entry.startTime) {
      showToast('结束时间不能早于开始时间')
      return
    }
  }

  const oldTime = entry[field]
  logStore.updateEntry(props.log.id, entry.id, { [field]: newTime })
  logStore.pushUndoStack({
    type: 'edit_time',
    entryId: entry.id,
    timeField: field,
    oldTime,
    newTime
  })
  showToast('时间已更新')
}

function handleEditContent(entry: LogEntry) {
  const newContent = prompt('编辑内容', entry.content)
  if (newContent === null || newContent === entry.content) return

  const oldContent = entry.content
  logStore.updateEntry(props.log.id, entry.id, { content: newContent })
  logStore.pushUndoStack({
    type: 'edit_content',
    entryId: entry.id,
    oldContent,
    newContent
  })
}

function handleUndo() {
  const result = logStore.undo(props.log.id)
  if (result) {
    showToast('已撤销')
  }
}

function handleUndoKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault()
    handleUndo()
  }
}

function handleExport() {
  showExportDialog.value = true
}

function handleExportConfirm(fileName: string) {
  let md = `# 日志 ${props.log.date}\n\n## 时间记录\n\n`

  const buildTree = (parentId?: string, indent: number = 0): string => {
    let result = ''
    const children = sortedEntries.value.filter(e =>
      parentId ? e.parentId === parentId : !e.parentId
    )

    for (const entry of children) {
      const prefix = '  '.repeat(indent) + '- '
      const timeStr = entry.type === 'period' && !entry.isPeriodStart
        ? `${entry.startTime} - ${entry.endTime}`
        : entry.startTime

      result += `${prefix}${timeStr} ${entry.content || '（空）'}\n`

      if (entry.isPeriodStart && !entry.collapsed) {
        result += buildTree(entry.id, indent + 1)
      }
    }

    return result
  }

  md += buildTree()

  const stats = calculateStats()
  md += `\n## 统计\n\n`
  md += `- 总条目数: ${stats.total}\n`
  md += `- 时间段数: ${stats.periods}\n`
  md += `- 时间点数: ${stats.points}\n`

  downloadFile(md, `${fileName}.md`, 'text/markdown')
  showExportDialog.value = false
  showToast('导出成功')
}

function calculateStats() {
  const total = entries.value.length
  const periods = entries.value.filter(e => e.type === 'period').length
  const points = entries.value.filter(e => e.type === 'point').length
  return { total, periods, points }
}

function downloadFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

function handleSave() {
  emit('save')
}

onMounted(() => {
  document.addEventListener('keydown', handleUndoKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleUndoKeydown)
  if (toastTimer.value) clearTimeout(toastTimer.value)
})
</script>

<template>
  <div class="log-editor">
    <div class="editor-header">
      <div class="header-left">
        <h2 class="editor-title">{{ log.date }}</h2>
        <button
          class="undo-btn"
          :class="{ disabled: !logStore.canUndo }"
          :disabled="!logStore.canUndo"
          @click="handleUndo"
          title="撤销 (Ctrl+Z)"
        >
          ↩ 撤销
        </button>
      </div>
      <div class="editor-actions">
        <AnimeButton type="secondary" @click="handleExport">导出</AnimeButton>
        <AnimeButton @click="handleSave">保存</AnimeButton>
      </div>
    </div>

    <div class="entries-list">
      <LogEntryItem
        v-for="entry in visibleEntries"
        :key="entry.id"
        :entry="entry"
        :is-new="entry.id === newEntryId"
        :is-search-match="searchResultIds.includes(entry.id)"
        :hidden-count="entry.collapsed ? getHiddenCount(entry) : 0"
        @toggle-collapse="handleToggleCollapse"
        @create-period="handleCreatePeriod"
        @delete-entry="handleDeleteEntry"
        @edit-time="handleEditTime"
        @edit-content="handleEditContent"
      />

      <div v-if="visibleEntries.length === 0" class="empty-entries">
        暂无条目，在下方输入内容添加
      </div>
    </div>

    <div class="add-entry-form">
      <input
        ref="newEntryInputRef"
        v-model="newContent"
        type="text"
        class="content-input"
        placeholder="记录内容...（回车添加）"
        @keydown="handleAddKeydown"
      />
      <AnimeButton @click="addEntry">添加</AnimeButton>
    </div>

    <Teleport to="body">
      <DeleteConfirmDialog
        v-if="showDeleteDialog"
        :content="deleteTarget?.content || '（空条目）'"
        :child-count="deleteChildCount"
        @confirm="handleDeleteConfirm"
        @cancel="showDeleteDialog = false"
      />

      <ContentInputDialog
        v-if="showContentDialog"
        title="创建时间段"
        :allow-empty="true"
        placeholder="输入内容（可选）..."
        @confirm="handleContentDialogConfirm"
        @cancel="showContentDialog = false"
      />

      <ExportDialog
        v-if="showExportDialog"
        :default-name="`日志_${log.date}`"
        @confirm="handleExportConfirm"
        @cancel="showExportDialog = false"
      />
    </Teleport>

    <Transition name="toast">
      <div v-if="toastMessage" class="toast-message">
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-editor {
  padding: $spacing-lg;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $spacing-md;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.editor-title {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
}

.undo-btn {
  padding: 4px 12px;
  background: rgba($sakura, 0.1);
  border: 1px solid rgba($sakura, 0.3);
  border-radius: $border-radius-sm;
  color: $sakura-dark;
  font-size: $font-size-sm;
  cursor: pointer;
  transition: $transition-fast;

  &:hover:not(.disabled) {
    background: rgba($sakura, 0.2);
  }

  &.disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.editor-actions {
  display: flex;
  gap: $spacing-sm;
}

.entries-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
  padding: $spacing-sm 0;
}

.empty-entries {
  text-align: center;
  color: $gray-400;
  padding: $spacing-xl;
  font-size: $font-size-base;
}

.add-entry-form {
  display: flex;
  gap: $spacing-sm;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border-radius: $border-radius;
  flex-shrink: 0;
}

.content-input {
  flex: 1;
  padding: $spacing-sm $spacing-md;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius-sm;
  font-size: $font-size-base;
  color: $gray-800;

  &:focus {
    outline: none;
    border-color: $sakura;
  }

  &::placeholder {
    color: $gray-400;
  }
}

.toast-message {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border-radius: 20px;
  font-size: $font-size-sm;
  z-index: 2000;
}

.toast-enter-active {
  animation: toastIn 0.3s ease;
}

.toast-leave-active {
  animation: toastOut 0.3s ease;
}

@keyframes toastIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@keyframes toastOut {
  from {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  to {
    opacity: 0;
    transform: translateX(-50%) translateY(10px);
  }
}
</style>
