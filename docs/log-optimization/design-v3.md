# 日志功能优化设计文档 V3（最终版）

## 概述

本文档整合V1和V2的所有需求，提供完整的日志功能优化设计方案。涵盖导出功能、时间段管理、视觉设计、交互优化等全部功能点。

---

## 一、功能需求清单

### 1.1 导出功能
| 项目 | 说明 |
|------|------|
| 位置 | 日志页面右上角，"+ 今日日志"按钮左侧 |
| 格式 | Markdown |
| 触发 | 点击"导出"按钮，直接下载文件 |
| 文件名 | `日志_YYYY-MM-DD.md` |

### 1.2 时间记录简化
| 项目 | 说明 |
|------|------|
| 添加方式 | 点击"添加"自动生成当前时间 |
| 输入框 | 只保留内容输入，删除类型选择和时间输入 |
| 时间精度 | 分钟级（HH:MM） |

### 1.3 时间段管理
| 项目 | 说明 |
|------|------|
| 创建方式 | 点击条目右侧"创建段"按钮 |
| 时间计算 | startTime=被点击条目时间，endTime=点击时的当前时间 |
| 最大层级 | 3层（Level 0, 1, 2） |
| 视觉表示 | 左侧竖线连接 + 缩进 |
| 折叠展开 | 支持收起/展开子条目 |
| 颜色区分 | 不同层级不同背景色，起止时间不同文字色 |

### 1.4 时间编辑
| 项目 | 说明 |
|------|------|
| 触发方式 | 点击时间文本 |
| 输入方式 | 原生 `<input type="time">`（V3先用原生，后续优化滚轮） |
| 约束条件 | 不能晚于子条目，不能早于父条目 |

### 1.5 删除功能
| 项目 | 说明 |
|------|------|
| 触发方式 | 点击条目右侧"×"按钮 |
| 删除规则 | 删除父条目时，同时删除所有子条目 |
| 撤销支持 | 删除操作可撤销（5秒内） |

---

## 二、数据结构

### 2.1 LogEntry 接口

```typescript
interface LogEntry {
  id: string                    // 唯一标识
  type: 'point' | 'period'      // 类型：时间点/时间段
  startTime: string             // 开始时间，格式 "HH:MM"
  endTime: string               // 结束时间，point类型为空字符串
  content: string               // 内容
  tags: string[]                // 标签数组
  parentId?: string             // 父条目ID，根级为undefined
  level: number                 // 层级 0-2
  isPeriodStart: boolean        // 是否是时间段起点
  collapsed?: boolean           // 是否折叠（仅对有时间段的起点有效）
}
```

### 2.2 数据示例

```typescript
// 示例数据结构
const entries: LogEntry[] = [
  {
    id: '1',
    type: 'point',
    startTime: '21:45',
    endTime: '',
    content: '改项目',
    tags: [],
    level: 0,
    isPeriodStart: true,      // 有子段，标记为起点
    collapsed: false
  },
  {
    id: '2',
    type: 'period',
    startTime: '21:47',
    endTime: '21:50',
    content: '写作业',
    tags: [],
    parentId: '1',
    level: 1,
    isPeriodStart: true,      // 还有子段
    collapsed: false
  },
  {
    id: '3',
    type: 'period',
    startTime: '21:50',
    endTime: '21:52',
    content: '写完了',
    tags: [],
    parentId: '2',
    level: 2,
    isPeriodStart: false      // 终点
  },
  {
    id: '4',
    type: 'point',
    startTime: '21:52',
    endTime: '',
    content: '休息',
    tags: [],
    parentId: '1',
    level: 1,
    isPeriodStart: false
  }
]
```

---

## 三、视觉设计

### 3.1 整体布局

```
┌─────────────────────────────────────────────────────────────┐
│  时间日志                                    [导出] [+今日日志] │
├─────────────────────────────────────────────────────────────┤
│ ┌──────────────┐  ┌─────────────────────────────────────────┐ │
│ │  2026年      │  │  2026-04-10                    [取消][保存]│ │
│ │  ▼ 04月      │  ├─────────────────────────────────────────┤ │
│ │    ▼ 04-10   │  │                                         │ │
│ │      04-09   │  │  ▼ 21:45 改项目                [创建段][×]│ │
│ │      04-08   │  │  │                                        │ │
│ │              │  │  ├─ ▼ 21:47 写作业             [创建段][×]│ │
│ │              │  │  │ │                                      │ │
│ │              │  │  │ └─ 21:50 写完了                       [×]│ │
│ │              │  │  │                                        │ │
│ │              │  │  └─ 21:52 休息                           [×]│ │
│ │              │  │                                         │ │
│ │              │  │  22:00 新项目                    [创建段][×]│ │
│ │              │  │                                         │ │
│ │              │  ├─────────────────────────────────────────┤ │
│ │              │  │  [________________] [添加]              │ │
│ └──────────────┘  └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 颜色方案

#### 层级背景色
| 层级 | 背景色 | 说明 |
|------|--------|------|
| Level 0 | `rgba(255, 255, 255, 0.6)` | 白色，根级条目 |
| Level 1 | `rgba(255, 230, 235, 0.5)` | 浅粉色，子条目 |
| Level 2 | `rgba(255, 200, 210, 0.4)` | 较深粉色，孙条目 |

#### 时间文字色
| 类型 | 颜色 | 说明 |
|------|------|------|
| 时间段起点 | `#E83E8C` | 深粉色，强调 |
| 时间段终点 | `#F56C6C` | 红粉色 |
| 普通时间点 | `#606266` | 灰色 |

#### 连接线颜色
```css
background: linear-gradient(
  to bottom,
  rgba(232, 62, 140, 0.6),   // 顶部深
  rgba(232, 62, 140, 0.2)    // 底部浅
);
```

### 3.3 条目组件结构

```
┌─────────────────────────────────────────────────────────────┐
│ [折叠] [时间] [内容]                    [创建段] [删除]      │
└─────────────────────────────────────────────────────────────┘

折叠按钮: 有子条目时显示 ▼/▶，无子条目时显示竖线
时间: 可点击编辑，不同状态不同颜色
内容: 纯文本展示
创建段: Level < 2 时显示，用于创建子时间段
删除: × 按钮，点击删除
```

---

## 四、交互设计

### 4.1 添加条目

```
用户流程:
1. 在底部输入框输入内容
2. 点击"添加"按钮
3. 系统自动获取当前时间 HH:MM
4. 创建 type='point' 的新条目
5. 新条目添加到列表末尾（按时间排序）
```

**代码逻辑:**
```typescript
const addEntry = () => {
  if (!newContent.value.trim()) return
  
  const now = new Date()
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  
  const newEntry: LogEntry = {
    id: generateUUID(),
    type: 'point',
    startTime: timeStr,
    endTime: '',
    content: newContent.value.trim(),
    tags: [],
    level: 0,              // 新条目默认根级
    isPeriodStart: false
  }
  
  entries.value.push(newEntry)
  sortEntries()           // 按时间排序
  newContent.value = ''
}
```

### 4.2 创建时间段

```
用户流程:
1. 用户点击条目A的"创建段"按钮
2. 系统记录当前时间作为 endTime
3. 创建新条目B:
   - type='period'
   - startTime=条目A的时间
   - endTime=当前时间
   - parentId=条目A.id
   - level=条目A.level + 1
   - isPeriodStart=false
4. 设置条目A.isPeriodStart=true
5. 显示撤销提示（5秒）
```

**代码逻辑:**
```typescript
const createPeriod = (parentEntry: LogEntry) => {
  if (parentEntry.level >= 2) return  // 最多3层
  
  const now = new Date()
  const endTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  
  const newEntry: LogEntry = {
    id: generateUUID(),
    type: 'period',
    startTime: parentEntry.startTime,
    endTime: endTimeStr,
    content: '',           // 用户立即编辑内容
    tags: [],
    parentId: parentEntry.id,
    level: parentEntry.level + 1,
    isPeriodStart: false
  }
  
  entries.value.push(newEntry)
  
  // 更新父条目
  const parent = entries.value.find(e => e.id === parentEntry.id)
  if (parent) {
    parent.isPeriodStart = true
  }
  
  // 记录可撤销操作
  recordUndoAction({
    type: 'create_period',
    entryId: newEntry.id,
    parentId: parentEntry.id
  })
  
  // 进入编辑模式
  editingEntryId.value = newEntry.id
}
```

### 4.3 删除条目

```
删除规则:
1. 删除父条目时，级联删除所有子条目
2. 删除后检查父条目是否还有子条目，无则 isPeriodStart=false
3. 记录删除操作，支持撤销
```

**代码逻辑:**
```typescript
const deleteEntry = (entry: LogEntry) => {
  const idsToDelete = new Set<string>()
  
  // 递归收集所有子条目
  const collectChildren = (parentId: string) => {
    entries.value.forEach(e => {
      if (e.parentId === parentId) {
        idsToDelete.add(e.id)
        collectChildren(e.id)
      }
    })
  }
  
  idsToDelete.add(entry.id)
  collectChildren(entry.id)
  
  // 保存被删除的条目用于撤销
  const deletedEntries = entries.value.filter(e => idsToDelete.has(e.id))
  recordUndoAction({
    type: 'delete',
    entries: deletedEntries
  })
  
  // 执行删除
  entries.value = entries.value.filter(e => !idsToDelete.has(e.id))
  
  // 更新父条目状态
  if (entry.parentId) {
    const stillHasChildren = entries.value.some(e => e.parentId === entry.parentId)
    if (!stillHasChildren) {
      const parent = entries.value.find(e => e.id === entry.parentId)
      if (parent) parent.isPeriodStart = false
    }
  }
}
```

### 4.4 编辑时间

```
用户流程:
1. 点击时间文本
2. 显示时间输入框（原生time input）
3. 用户修改时间
4. 验证时间合法性
5. 合法则保存并重新排序
6. 不合法则提示错误
```

**验证逻辑:**
```typescript
const validateTimeEdit = (entry: LogEntry, newTime: string): { valid: boolean; error?: string } => {
  // 不能晚于子条目
  const children = entries.value.filter(e => e.parentId === entry.id)
  for (const child of children) {
    if (newTime >= child.startTime) {
      return { valid: false, error: '时间不能晚于子条目' }
    }
  }
  
  // 不能早于父条目
  if (entry.parentId) {
    const parent = entries.value.find(e => e.id === entry.parentId)
    if (parent && newTime <= parent.startTime) {
      return { valid: false, error: '时间不能早于父条目' }
    }
  }
  
  // 不能与其他条目时间冲突（可选）
  // ...
  
  return { valid: true }
}
```

### 4.5 折叠/展开

```
用户流程:
1. 点击折叠按钮（▼/▶）
2. 切换 collapsed 状态
3. 重新计算可见条目列表
```

**代码逻辑:**
```typescript
const visibleEntries = computed(() => {
  const visible: LogEntry[] = []
  const hiddenParentIds = new Set<string>()
  
  for (const entry of sortedEntries.value) {
    // 检查是否被折叠的父条目隐藏
    if (entry.parentId && hiddenParentIds.has(entry.parentId)) {
      // 检查父条目是否折叠
      const parent = entries.value.find(e => e.id === entry.parentId)
      if (parent?.collapsed) {
        continue  // 隐藏此条目
      }
    }
    
    visible.push(entry)
    
    // 如果当前条目折叠，记录其ID
    if (entry.collapsed && entry.isPeriodStart) {
      hiddenParentIds.add(entry.id)
    }
  }
  
  return visible
})
```

### 4.6 撤销功能

```
支持撤销的操作:
1. 创建时间段
2. 删除条目（包括级联删除）

撤销规则:
- 5秒内可撤销
- 显示 toast 提示
- 支持 Ctrl+Z 快捷键
```

**代码逻辑:**
```typescript
interface UndoAction {
  type: 'create_period' | 'delete'
  timestamp: number
  data: any
}

const lastAction = ref<UndoAction | null>(null)
const undoToastVisible = ref(false)

const recordUndoAction = (action: Omit<UndoAction, 'timestamp'>) => {
  lastAction.value = {
    ...action,
    timestamp: Date.now()
  }
  undoToastVisible.value = true
  
  // 5秒后清除
  setTimeout(() => {
    if (lastAction.value?.timestamp === action.timestamp) {
      lastAction.value = null
      undoToastVisible.value = false
    }
  }, 5000)
}

const undo = () => {
  if (!lastAction.value) return
  
  if (Date.now() - lastAction.value.timestamp > 5000) {
    showMessage('已超过撤销时间')
    return
  }
  
  if (lastAction.value.type === 'create_period') {
    // 删除创建的时间段
    const { entryId, parentId } = lastAction.value.data
    entries.value = entries.value.filter(e => e.id !== entryId)
    
    // 检查父条目是否还有子条目
    const stillHasChildren = entries.value.some(e => e.parentId === parentId)
    if (!stillHasChildren) {
      const parent = entries.value.find(e => e.id === parentId)
      if (parent) parent.isPeriodStart = false
    }
  } else if (lastAction.value.type === 'delete') {
    // 恢复删除的条目
    entries.value.push(...lastAction.value.data.entries)
    sortEntries()
  }
  
  lastAction.value = null
  undoToastVisible.value = false
}

// 快捷键
onMounted(() => {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault()
      undo()
    }
  })
})
```

### 4.7 导出功能

```
用户流程:
1. 点击"导出"按钮
2. 生成 Markdown 内容
3. 触发文件下载
```

**代码逻辑:**
```typescript
const exportLog = () => {
  const date = props.log.date
  let mdContent = `# 日志 ${date}\n\n`
  mdContent += `## 时间记录\n\n`
  
  // 构建层级结构
  const buildTree = (parentId?: string, indent: number = 0): string => {
    let result = ''
    const children = sortedEntries.value.filter(e => e.parentId === parentId)
    
    for (const entry of children) {
      const prefix = '  '.repeat(indent) + '- '
      const timeStr = entry.type === 'period' 
        ? `${entry.startTime} - ${entry.endTime}`
        : entry.startTime
      
      result += `${prefix}${timeStr} ${entry.content}\n`
      
      // 递归添加子条目
      result += buildTree(entry.id, indent + 1)
    }
    
    return result
  }
  
  mdContent += buildTree()
  
  // 统计信息
  const periodCount = entries.value.filter(e => e.type === 'period').length
  mdContent += `\n## 统计\n\n`
  mdContent += `- 总条目数: ${entries.value.length}\n`
  mdContent += `- 时间段数: ${periodCount}\n`
  
  // 下载文件
  const blob = new Blob([mdContent], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `日志_${date}.md`
  a.click()
  URL.revokeObjectURL(url)
}
```

---

## 五、组件设计

### 5.1 组件清单

| 组件名 | 类型 | 说明 |
|--------|------|------|
| LogEditor | 页面组件 | 日志编辑主页面 |
| LogEntryItem | 功能组件 | 单条日志条目 |
| LogExporter | 功能组件 | 导出功能（可内联） |
| UndoToast | UI组件 | 撤销提示条 |

### 5.2 LogEditor.vue

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { TimeLog, LogEntry } from '@/types'
import LogEntryItem from './LogEntryItem.vue'
import UndoToast from './UndoToast.vue'

const props = defineProps<{
  log: TimeLog
}>()

const emit = defineEmits<{
  save: [entries: LogEntry[]]
  close: []
}>()

// 数据
const entries = ref<LogEntry[]>([...props.log.entries])
const newContent = ref('')

// 排序后的条目
const sortedEntries = computed(() => {
  return [...entries.value].sort((a, b) => a.startTime.localeCompare(b.startTime))
})

// 可见条目（考虑折叠）
const visibleEntries = computed(() => {
  // ... 见4.5节代码
})

// 撤销相关
const lastAction = ref<UndoAction | null>(null)
const undoToastVisible = ref(false)

// 方法
const addEntry = () => { /* ... */ }
const createPeriod = (parentEntry: LogEntry) => { /* ... */ }
const deleteEntry = (entry: LogEntry) => { /* ... */ }
const editTime = (entry: LogEntry, newTime: string) => { /* ... */ }
const toggleCollapse = (entry: LogEntry) => { /* ... */ }
const undo = () => { /* ... */ }
const exportLog = () => { /* ... */ }
const save = () => {
  emit('save', entries.value)
}
</script>

<template>
  <div class="log-editor">
    <!-- 头部 -->
    <header class="editor-header">
      <h2 class="editor-title">{{ log.date }}</h2>
      <div class="header-actions">
        <button class="export-btn" @click="exportLog">导出</button>
        <button class="cancel-btn" @click="$emit('close')">取消</button>
        <button class="save-btn" @click="save">保存</button>
      </div>
    </header>
    
    <!-- 撤销提示 -->
    <UndoToast 
      v-if="undoToastVisible" 
      @undo="undo"
      @close="undoToastVisible = false"
    />
    
    <!-- 条目列表 -->
    <div class="entries-list">
      <LogEntryItem
        v-for="entry in visibleEntries"
        :key="entry.id"
        :entry="entry"
        :has-children="hasChildren(entry)"
        @create-period="createPeriod(entry)"
        @delete="deleteEntry(entry)"
        @edit-time="editTime(entry, $event)"
        @toggle-collapse="toggleCollapse(entry)"
      />
    </div>
    
    <!-- 空状态 -->
    <div v-if="entries.length === 0" class="empty-state">
      暂无记录，添加第一条日志吧
    </div>
    
    <!-- 添加新条目 -->
    <div class="add-entry-form">
      <input 
        v-model="newContent" 
        type="text" 
        placeholder="记录内容..."
        @keyup.enter="addEntry"
      />
      <button class="add-btn" @click="addEntry">添加</button>
    </div>
  </div>
</template>
```

### 5.3 LogEntryItem.vue

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LogEntry } from '@/types'

const props = defineProps<{
  entry: LogEntry
  hasChildren: boolean
}>()

const emit = defineEmits<{
  createPeriod: []
  delete: []
  editTime: [newTime: string]
  toggleCollapse: []
}>()

const isEditingTime = ref(false)
const editTimeValue = ref('')

const timeClass = computed(() => {
  if (props.entry.isPeriodStart) return 'period-start'
  if (props.entry.type === 'period') return 'period-end'
  return 'point'
})

const startEditTime = () => {
  editTimeValue.value = props.entry.startTime
  isEditingTime.value = true
}

const saveTime = () => {
  if (editTimeValue.value !== props.entry.startTime) {
    emit('editTime', editTimeValue.value)
  }
  isEditingTime.value = false
}
</script>

<template>
  <div 
    class="log-entry-item"
    :class="[`level-${entry.level}`, { 'period-start': entry.isPeriodStart }]"
  >
    <!-- 连接线和折叠按钮 -->
    <div class="connector">
      <button 
        v-if="hasChildren"
        class="collapse-btn"
        @click="$emit('toggleCollapse')"
      >
        {{ entry.collapsed ? '▶' : '▼' }}
      </button>
      <div v-else class="line"></div>
    </div>
    
    <!-- 时间 -->
    <div class="time" :class="timeClass">
      <input
        v-if="isEditingTime"
        v-model="editTimeValue"
        type="time"
        class="time-input"
        @blur="saveTime"
        @keyup.enter="saveTime"
      />
      <span v-else class="time-text" @click="startEditTime">
        <template v-if="entry.type === 'period' && !entry.isPeriodStart">
          {{ entry.startTime }} - {{ entry.endTime }}
        </template>
        <template v-else>
          {{ entry.startTime }}
        </template>
      </span>
    </div>
    
    <!-- 内容 -->
    <div class="content">{{ entry.content }}</div>
    
    <!-- 操作按钮 -->
    <div class="actions">
      <button 
        v-if="entry.level < 2"
        class="create-period-btn"
        @click="$emit('createPeriod')"
      >
        创建段
      </button>
      <button class="delete-btn" @click="$emit('delete')">×</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.log-entry-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: $border-radius;
  transition: background 0.2s;
  
  // 层级背景色
  &.level-0 {
    background: rgba(255, 255, 255, 0.6);
  }
  &.level-1 {
    background: rgba(255, 230, 235, 0.5);
    margin-left: 20px;
  }
  &.level-2 {
    background: rgba(255, 200, 210, 0.4);
    margin-left: 40px;
  }
  
  &:hover {
    filter: brightness(0.98);
  }
}

.connector {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  
  .collapse-btn {
    background: none;
    border: none;
    color: $sakura;
    cursor: pointer;
    font-size: 12px;
    padding: 4px;
  }
  
  .line {
    width: 2px;
    height: 24px;
    background: linear-gradient(
      to bottom,
      rgba(232, 62, 140, 0.6),
      rgba(232, 62, 140, 0.2)
    );
  }
}

.time {
  min-width: 100px;
  
  &.period-start .time-text {
    color: #E83E8C;
    font-weight: 600;
  }
  
  &.period-end .time-text {
    color: #F56C6C;
  }
  
  &.point .time-text {
    color: #606266;
  }
  
  .time-text {
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    
    &:hover {
      background: rgba(0, 0, 0, 0.05);
    }
  }
  
  .time-input {
    border: 1px solid $sakura;
    border-radius: 4px;
    padding: 4px;
    font-size: 14px;
  }
}

.content {
  flex: 1;
  color: $gray-700;
}

.actions {
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s;
  
  .log-entry-item:hover & {
    opacity: 1;
  }
  
  .create-period-btn {
    padding: 4px 12px;
    background: rgba($sakura, 0.1);
    border: 1px solid rgba($sakura, 0.3);
    border-radius: 4px;
    color: $sakura;
    font-size: 12px;
    cursor: pointer;
    
    &:hover {
      background: rgba($sakura, 0.2);
    }
  }
  
  .delete-btn {
    width: 28px;
    height: 28px;
    background: rgba($danger, 0.1);
    border: none;
    border-radius: 50%;
    color: $danger;
    cursor: pointer;
    font-size: 16px;
    
    &:hover {
      background: rgba($danger, 0.2);
    }
  }
}
</style>
```

### 5.4 UndoToast.vue

```vue
<script setup lang="ts">
defineEmits<{
  undo: []
  close: []
}>()
</script>

<template>
  <div class="undo-toast">
    <span class="message">已执行操作</span>
    <button class="undo-btn" @click="$emit('undo')">撤销</button>
    <button class="close-btn" @click="$emit('close')">×</button>
  </div>
</template>

<style scoped lang="scss">
.undo-toast {
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 8px;
  color: white;
  z-index: 1000;
  
  .undo-btn {
    background: $sakura;
    border: none;
    border-radius: 4px;
    padding: 6px 16px;
    color: white;
    cursor: pointer;
    font-weight: 500;
    
    &:hover {
      background: darken($sakura, 10%);
    }
  }
  
  .close-btn {
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    cursor: pointer;
    font-size: 18px;
    
    &:hover {
      color: white;
    }
  }
}
</style>
```

---

## 六、实现计划

### Phase 1: 基础功能（预计2天）
- [ ] 修改 types/index.ts 添加新字段
- [ ] 重写 LogEditor.vue 基础框架
- [ ] 实现添加条目（自动生成时间）
- [ ] 实现导出功能
- [ ] 实现基础删除功能

### Phase 2: 时间段功能（预计3天）
- [ ] 创建 LogEntryItem.vue 组件
- [ ] 实现"创建段"按钮逻辑
- [ ] 实现层级计算（最多3层）
- [ ] 实现连接线渲染
- [ ] 实现颜色区分（层级+起止）
- [ ] 实现级联删除

### Phase 3: 高级功能（预计2天）
- [ ] 实现折叠/展开功能
- [ ] 实现撤销功能（创建段+删除）
- [ ] 实现时间编辑和验证
- [ ] 添加 Ctrl+Z 快捷键
- [ ] 测试和优化

### Phase 4: 优化（后续版本）
- [ ] 时间滚轮选择器（替换原生input）
- [ ] 性能优化（虚拟滚动）
- [ ] 移动端适配
- [ ] 更多导出格式（JSON, CSV）

---

## 七、注意事项

1. **数据迁移**: 旧数据需要设置默认值 `level=0`, `isPeriodStart=false`
2. **性能**: 条目超过100条时考虑虚拟滚动
3. **快捷键**: Ctrl+Z 撤销，Enter 保存，Esc 取消编辑
4. **错误处理**: 时间验证失败时显示清晰错误提示
5. **用户体验**: 操作后给予视觉反馈（toast, 动画等）

---

## 八、Markdown导出示例

```markdown
# 日志 2026-04-10

## 时间记录

- 21:45 改项目
  - 21:47 写作业
    - 21:50 写完了
  - 21:52 休息
- 22:00 新项目
- 22:30 睡觉

## 统计

- 总条目数: 5
- 时间段数: 2
- 时间跨度: 21:45 - 22:30
- 总时长: 45分钟
```

---

**文档版本**: V3（最终版）  
**最后更新**: 2026-04-10  
**状态**: 待开发
