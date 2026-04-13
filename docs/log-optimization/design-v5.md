# 日志功能优化设计文档 V5（终极版）

> 本文档整合V3、V4及人性化改进，是开发唯一参考文档

***

## 一、功能总览

### 1.1 核心功能

| 功能   | 说明                  |
| ---- | ------------------- |
| 导出   | Markdown格式，支持自定义文件名 |
| 添加条目 | 回车直接创建，自动生成当前时间     |
| 时间段  | 最多3层嵌套，展开状态才能创建子条目  |
| 编辑   | 支持修改内容、起止时间         |
| 删除   | 级联删除，确认对话框          |
| 折叠   | 持久化状态，显示子条目计数       |
| 撤销   | 最多10步，左上角按钮或Ctrl+Z  |
| 搜索   | 支持按时间和内容搜索          |

### 1.2 人性化改进

| 改进点   | 方案            |
| ----- | ------------- |
| 快捷添加  | 输入框回车直接创建     |
| 空内容支持 | 允许创建空条目，后续编辑  |
| 自动展开  | 创建子条目时自动展开父条目 |
| 撤销按钮  | 左上角常驻按钮，不限时   |
| 自定义导出 | 支持自定义文件名      |
| 视觉反馈  | 新条目动画、操作提示    |
| 搜索功能  | 时间和内容双重搜索     |

***

## 二、数据结构

### 2.1 LogEntry

```typescript
interface LogEntry {
  id: string
  type: 'point' | 'period'
  startTime: string        // HH:MM
  endTime: string          // HH:MM，point为空
  content: string
  tags: string[]
  parentId?: string
  level: number            // 0-2
  isPeriodStart: boolean
  collapsed?: boolean
  createdAt: number        // 时间戳，用于排序
}
```

### 2.2 数据验证

```typescript
const validateEntry = (entry: Partial<LogEntry>) => {
  // 跨天检查
  if (entry.type === 'period' && entry.endTime < entry.startTime) {
    return { valid: false, error: '不支持跨天' }
  }
  
  // 层级检查
  if (entry.level < 0 || entry.level > 2) {
    return { valid: false, error: '层级错误' }
  }
  
  return { valid: true }
}
```

***

## 三、页面布局

### 3.1 LogView\.vue 布局

```
┌──────────────────────────────────────────────────────────────┐
│ 时间日志                          [导出] [撤销] [+今日日志]    │
├──────────────────────────────────────────────────────────────┤
│ ┌──────────────┐  ┌──────────────────────────────────────────┐ │
│ │ 🔍 搜索...   │  │  2026-04-10                     [保存]   │ │
│ ├──────────────┤  ├──────────────────────────────────────────┤ │
│ │  2026年 ▼    │  │                                          │ │
│ │  ├─04月 ▼    │  │  ▼ 21:45 改项目               [创建段][×]│ │
│ │  │ ├─04-10   │  │  │                                       │ │
│ │  │ ├─04-09   │  │  ├─ ▼ 21:47 写作业            [创建段][×]│ │
│ │  │ └─04-08   │  │  │ │                                     │ │
│ │  └─03月      │  │  │ └─ 21:50 写完了                    [×]│ │
│ │              │  │  │                                       │ │
│ │              │  │  └─ 21:52 休息                         [×]│ │
│ │              │  │                                          │ │
│ │              │  │  22:00 新项目                   [创建段][×]│ │
│ │              │  │                                          │ │
│ │              │  ├──────────────────────────────────────────┤ │
│ │              │  │  [___________________________] [添加]    │ │
│ └──────────────┘  └──────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 颜色方案

```css
/* 层级背景 */
.level-0 { background: rgba(255, 255, 255, 0.6); }
.level-1 { background: rgba(255, 230, 235, 0.5); margin-left: 20px; }
.level-2 { background: rgba(255, 200, 210, 0.4); margin-left: 40px; }

/* 时间颜色 */
.period-start { color: #E83E8C; font-weight: 600; }  /* 起点深粉 */
.period-end   { color: #F56C6C; }                    /* 终点红粉 */
.point        { color: #606266; }                    /* 普通灰色 */

/* 连接线 */
.connector-line {
  width: 2px;
  background: linear-gradient(to bottom, rgba(232, 62, 140, 0.6), rgba(232, 62, 140, 0.2));
}
```

***

## 四、交互设计

### 4.1 添加条目

```
用户流程:
1. 在底部输入框输入内容（可为空）
2. 按回车或点击"添加"
3. 获取当前时间 HH:MM
4. 创建条目并添加到列表
5. 新条目高亮动画（淡入+轻微上移）
6. 输入框保持焦点，方便连续添加

代码:
const addEntry = () => {
  const now = new Date()
  const timeStr = formatTime(now)
  
  const entry: LogEntry = {
    id: generateUUID(),
    type: 'point',
    startTime: timeStr,
    endTime: '',
    content: newContent.value.trim(),  // 允许空
    tags: [],
    level: 0,
    isPeriodStart: false,
    createdAt: Date.now()
  }
  
  entries.value.push(entry)
  sortEntries()
  newContent.value = ''
  
  // 视觉反馈
  highlightNewEntry(entry.id)
}
```

### 4.2 创建时间段

```
用户流程:
1. 点击条目右侧"创建段"按钮
2. 检查：
   - 条目level < 2
   - 条目不是折叠状态
3. 弹出内容输入框（可选，回车可跳过）
4. 获取当前时间作为endTime
5. 创建条目
6. 自动展开父条目（如果折叠）
7. 新子条目高亮动画
8. 添加到撤销队列

代码:
const createPeriod = async (parentEntry: LogEntry) => {
  // 检查层级
  if (parentEntry.level >= 2) return
  
  // 检查折叠状态
  if (parentEntry.collapsed) {
    showMessage('请先展开条目')
    return
  }
  
  // 弹出输入框（可跳过）
  const content = await showContentInputDialog({
    title: '创建时间段',
    allowEmpty: true,
    placeholder: '输入内容（可选）...'
  })
  
  // 获取当前时间
  const endTime = formatTime(new Date())
  
  // 检查跨天
  if (endTime < parentEntry.startTime) {
    showMessage('不支持跨天时间段')
    return
  }
  
  const newEntry: LogEntry = {
    id: generateUUID(),
    type: 'period',
    startTime: parentEntry.startTime,
    endTime,
    content: content || '',  // 允许空
    tags: [],
    parentId: parentEntry.id,
    level: parentEntry.level + 1,
    isPeriodStart: false,
    createdAt: Date.now()
  }
  
  entries.value.push(newEntry)
  
  // 更新父条目
  parentEntry.isPeriodStart = true
  
  // 自动展开
  if (parentEntry.collapsed) {
    parentEntry.collapsed = false
    saveCollapsedState()
  }
  
  sortEntries()
  
  // 视觉反馈
  highlightNewEntry(newEntry.id)
  
  // 记录撤销
  pushUndoStack({
    type: 'create_period',
    entryId: newEntry.id,
    parentId: parentEntry.id
  })
}
```

### 4.3 编辑条目

```
支持编辑:
- 内容：点击内容文本直接编辑
- 时间：点击时间文本弹出time input
- 起止时间：时间段可分别编辑startTime和endTime

时间编辑验证:
- 不能早于父条目
- 不能晚于子条目
- 不能跨天（period的endTime >= startTime）

代码:
const editEntryTime = (entry: LogEntry, newTime: string, isEndTime = false) => {
  const timeField = isEndTime ? 'endTime' : 'startTime'
  const oldTime = entry[timeField]
  
  // 验证
  if (!isEndTime) {
    // 检查父条目
    if (entry.parentId) {
      const parent = entries.value.find(e => e.id === entry.parentId)
      if (parent && newTime <= parent.startTime) {
        showMessage('不能早于父条目')
        return false
      }
    }
    // 检查子条目
    const children = entries.value.filter(e => e.parentId === entry.id)
    for (const child of children) {
      if (newTime >= child.startTime) {
        showMessage('不能晚于子条目')
        return false
      }
    }
  } else {
    // endTime不能早于startTime
    if (newTime < entry.startTime) {
      showMessage('结束时间不能早于开始时间')
      return false
    }
  }
  
  // 保存旧值用于撤销
  pushUndoStack({
    type: 'edit_time',
    entryId: entry.id,
    timeField,
    oldTime,
    newTime
  })
  
  // 更新
  entry[timeField] = newTime
  sortEntries()
  return true
}
```

### 4.4 删除条目

```
用户流程:
1. 点击"×"按钮
2. 查找所有子条目（递归）
3. 弹出确认对话框，显示"将同时删除N个子条目"
4. 用户确认后：
   - 保存到撤销队列
   - 删除条目及子条目
   - 更新父条目isPeriodStart状态
5. 如果是删除中间节点：
   - 子条目提升（parentId改为当前条目的parentId）
   - 子条目level减1

代码:
const deleteEntry = (entry: LogEntry) => {
  // 收集所有要删除的条目
  const idsToDelete = new Set<string>()
  const collectIds = (id: string) => {
    idsToDelete.add(id)
    entries.value.forEach(e => {
      if (e.parentId === id) collectIds(e.id)
    })
  }
  collectIds(entry.id)
  
  const childCount = idsToDelete.size - 1
  
  // 确认对话框
  const confirmed = await showDeleteConfirm({
    content: entry.content || '（空条目）',
    childCount
  })
  
  if (!confirmed) return
  
  // 保存用于撤销
  const deletedEntries = entries.value.filter(e => idsToDelete.has(e.id))
  
  pushUndoStack({
    type: 'delete',
    entries: deletedEntries,
    parentId: entry.parentId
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

### 4.5 折叠/展开

```
用户流程:
1. 点击折叠按钮（▼/▶）
2. 切换collapsed状态
3. 保存到localStorage
4. 重新计算可见条目

折叠计数:
- 显示该条目下所有直接和间接子条目总数

代码:
const toggleCollapse = (entry: LogEntry) => {
  if (!entry.isPeriodStart) return  // 只有起点可折叠
  
  entry.collapsed = !entry.collapsed
  saveCollapsedState(logId.value, entry.id, entry.collapsed)
}

const getHiddenCount = (entry: LogEntry): number => {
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

// 计算可见条目
const visibleEntries = computed(() => {
  const visible: LogEntry[] = []
  const hiddenParentIds = new Set<string>()
  
  for (const entry of sortedEntries.value) {
    // 检查是否被隐藏
    if (entry.parentId && hiddenParentIds.has(entry.parentId)) {
      const parent = entries.value.find(e => e.id === entry.parentId)
      if (parent?.collapsed) continue
    }
    
    visible.push(entry)
    
    if (entry.collapsed && entry.isPeriodStart) {
      hiddenParentIds.add(entry.id)
    }
  }
  
  return visible
})
```

### 4.6 撤销功能

```
撤销按钮位置: 页面左上角，"导出"按钮右侧

支持撤销的操作:
1. 创建时间段
2. 删除条目
3. 编辑时间

撤销规则:
- 最多10步历史
- 不限时间
- 支持Ctrl+Z快捷键
- 无操作时可禁用按钮

代码:
const MAX_UNDO = 10
const undoStack = ref<UndoAction[]>([])
const canUndo = computed(() => undoStack.value.length > 0)

const pushUndoStack = (action: UndoAction) => {
  undoStack.value.push(action)
  if (undoStack.value.length > MAX_UNDO) {
    undoStack.value.shift()
  }
}

const undo = () => {
  if (undoStack.value.length === 0) return
  
  const action = undoStack.value.pop()
  
  switch (action.type) {
    case 'create_period':
      entries.value = entries.value.filter(e => e.id !== action.entryId)
      updateParentStatus(action.parentId)
      break
    case 'delete':
      entries.value.push(...action.entries)
      sortEntries()
      break
    case 'edit_time':
      const entry = entries.value.find(e => e.id === action.entryId)
      if (entry) {
        entry[action.timeField] = action.oldTime
        sortEntries()
      }
      break
  }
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
2. 弹出对话框，输入文件名（默认：日志_2026-04-10）
3. 确认后生成Markdown
4. 触发下载

代码:
const exportLog = async () => {
  const defaultName = `日志_${log.value.date}`
  const fileName = await showExportDialog({ defaultName })
  
  if (!fileName) return
  
  let md = `# 日志 ${log.value.date}\n\n## 时间记录\n\n`
  
  const buildTree = (parentId?: string, indent: number = 0): string => {
    let result = ''
    const children = sortedEntries.value.filter(e => e.parentId === parentId)
    
    for (const entry of children) {
      const prefix = '  '.repeat(indent) + '- '
      const timeStr = entry.type === 'period' && !entry.isPeriodStart
        ? `${entry.startTime} - ${entry.endTime}`
        : entry.startTime
      
      result += `${prefix}${timeStr} ${entry.content}\n`
      
      if (entry.isPeriodStart && !entry.collapsed) {
        result += buildTree(entry.id, indent + 1)
      }
    }
    
    return result
  }
  
  md += buildTree()
  
  // 统计
  const stats = calculateStats()
  md += `\n## 统计\n\n`
  md += `- 总条目数: ${stats.total}\n`
  md += `- 时间段数: ${stats.periods}\n`
  md += `- 时间点数: ${stats.points}\n`
  
  // 下载
  downloadFile(md, `${fileName}.md`, 'text/markdown')
}
```

### 4.8 搜索功能

```
搜索位置: 左侧日志树上方

支持搜索:
- 按时间：输入"21:45"查找该时间的条目
- 按内容：输入关键词查找内容

搜索结果:
- 高亮匹配的条目
- 自动展开包含匹配项的父条目

代码:
const searchQuery = ref('')
const searchResults = computed(() => {
  if (!searchQuery.value.trim()) return []
  
  const query = searchQuery.value.trim().toLowerCase()
  
  return entries.value.filter(entry => {
    // 时间搜索
    if (entry.startTime.includes(query) || entry.endTime.includes(query)) {
      return true
    }
    // 内容搜索
    if (entry.content.toLowerCase().includes(query)) {
      return true
    }
    return false
  }).map(e => e.id)
})

// 自动展开包含搜索结果的父条目
watch(searchResults, (results) => {
  for (const entryId of results) {
    const entry = entries.value.find(e => e.id === entryId)
    if (entry?.parentId) {
      expandParent(entry.parentId)
    }
  }
})
```

***

## 五、组件清单

### 5.1 组件列表

| 组件                  | 路径                                           | 说明    |
| ------------------- | -------------------------------------------- | ----- |
| LogEditor           | `src/components/log/LogEditor.vue`           | 主编辑组件 |
| LogEntryItem        | `src/components/log/LogEntryItem.vue`        | 单条条目  |
| LogTree             | `src/components/log/LogTree.vue`             | 左侧日志树 |
| DeleteConfirmDialog | `src/components/log/DeleteConfirmDialog.vue` | 删除确认  |
| ContentInputDialog  | `src/components/log/ContentInputDialog.vue`  | 内容输入  |
| ExportDialog        | `src/components/log/ExportDialog.vue`        | 导出对话框 |

### 5.2 LogEntryItem.vue 结构

```vue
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
    <!-- 折叠按钮 -->
    <button 
      v-if="entry.isPeriodStart"
      class="collapse-btn"
      @click="toggleCollapse"
    >
      {{ entry.collapsed ? '▶' : '▼' }}
      <span v-if="entry.collapsed" class="count">[+{{ hiddenCount }}]</span>
    </button>
    <div v-else class="line"></div>
    
    <!-- 时间 -->
    <div class="time" :class="timeClass" @click="editTime">
      <span v-if="!isEditingTime">
        {{ displayTime }}
      </span>
      <input 
        v-else
        v-model="editTimeValue"
        type="time"
        @blur="saveTime"
        @keyup.enter="saveTime"
      />
    </div>
    
    <!-- 内容 -->
    <div 
      class="content" 
      :class="{ 'is-empty': !entry.content }"
      @click="editContent"
    >
      {{ entry.content || '（点击编辑）' }}
    </div>
    
    <!-- 操作 -->
    <div class="actions">
      <button 
        v-if="entry.level < 2"
        class="create-btn"
        @click="createPeriod"
      >创建段</button>
      <button class="delete-btn" @click="deleteEntry">×</button>
    </div>
  </div>
</template>
```

***

## 六、视觉反馈设计

### 6.1 新条目动画

```css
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

.log-entry-item.is-new {
  animation: slideIn 0.3s ease-out;
  background: rgba(232, 62, 140, 0.15) !important;
  transition: background 1s ease;
}
```

### 6.2 搜索高亮

```css
.log-entry-item.is-highlighted {
  box-shadow: 0 0 0 2px #E83E8C;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 2px rgba(232, 62, 140, 0.5); }
  50% { box-shadow: 0 0 0 4px rgba(232, 62, 140, 0.3); }
}
```

### 6.3 操作提示

```css
.toast-message {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border-radius: 20px;
  animation: fadeInOut 2s ease;
}
```

***

## 七、实现计划

### Phase 1: 基础架构（2天）

- [ ] 修改 types/index.ts
- [ ] 重写 LogEditor.vue 框架
- [ ] 实现添加条目（回车快捷）
- [ ] 实现基础编辑

### Phase 2: 核心功能（3天）

- [ ] LogEntryItem.vue
- [ ] 创建时间段
- [ ] 删除功能（确认对话框）
- [ ] 层级渲染和颜色
- [ ] 连接线

### Phase 3: 高级功能（2天）

- [ ] 折叠/展开
- [ ] 撤销功能（按钮+快捷键）
- [ ] 导出功能（自定义文件名）
- [ ] 搜索功能

### Phase 4: 优化（1天）

- [ ] 视觉反馈动画
- [ ] 边界测试
- [ ] Bug修复

***

## 八、验证清单

- [ ] 回车直接创建条目
- [ ] 空内容条目允许创建
- [ ] 创建子条目自动展开父条目
- [ ] 最多3层嵌套
- [ ] 折叠状态持久化
- [ ] 撤销按钮常驻，最多10步
- [ ] Ctrl+Z快捷键
- [ ] 导出支持自定义文件名
- [ ] 时间和内容搜索
- [ ] 新条目动画反馈
- [ ] 跨天时间被拒绝
- [ ] 时间编辑验证（不早于父，不晚于子）

***

**文档版本**: V5（终极版）\
**状态**: 可直接用于开发\
**最后更新**: 2026-04-10
