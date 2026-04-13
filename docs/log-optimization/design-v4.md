# 日志功能优化设计文档 V4（最终确认版）

## 概述

本文档基于V3和边界测试反馈，明确所有边界情况的处理方案，形成最终开发规范。

---

## 一、边界情况处理规范

### 1.1 时间相关边界

| 边界情况 | 处理方案 |
|----------|----------|
| 跨天时间段 | **不支持**。最大时间23:59，跨天内容请在第二天从00:00开始记录 |
| 同一时间点多条目 | 按创建顺序排列，先创建在前 |
| 同一分钟内多次点击 | 只支持**时:分**精度，不支持秒。同一分钟内多次操作可能产生零长度时间段，允许存在 |
| 子时间段早于父时间段 | **不允许**。时间编辑验证：子条目时间必须晚于父条目 |

### 1.2 层级嵌套边界

| 边界情况 | 处理方案 |
|----------|----------|
| 超过3层嵌套 | **不允许**。Level 2条目不显示"创建段"按钮 |
| 层级与时间矛盾 | 编辑时间时验证，不允许修改为会导致矛盾的时间 |

### 1.3 删除操作边界

| 边界情况 | 处理方案 |
|----------|----------|
| 级联删除确认 | **需要确认对话框**。删除父条目时提示"将同时删除N个子条目" |
| 删除中间节点 | 子条目提升为父条目的直接子节点（继承父条目的parentId） |

### 1.4 折叠功能边界

| 边界情况 | 处理方案 |
|----------|----------|
| 折叠状态持久化 | **持久化**。保存到localStorage，刷新后保持 |
| 折叠计数规则 | 显示该条目下所有直接和间接子条目的总数 |

### 1.5 导出功能边界

| 边界情况 | 处理方案 |
|----------|----------|
| 空内容条目 | **不允许导出空内容**。创建时间段时必须输入内容 |
| Markdown特殊字符 | **禁止使用**。输入时过滤 `# * _ ` 等特殊字符 |

### 1.6 撤销功能边界

| 边界情况 | 处理方案 |
|----------|----------|
| 撤销队列长度 | **最多10步**。维护一个10步的撤销历史 |
| 撤销时间限制 | **无限制**。不设置5秒限制，随时可撤销 |

### 1.7 其他边界

| 边界情况 | 处理方案 |
|----------|----------|
| 移动端适配 | **不考虑**。仅桌面端使用 |
| 键盘快捷键 | **不考虑**。基础Tab导航即可 |
| 并发编辑 | 任一页面保存都会更新数据库，从数据库取最新数据 |
| 数据非法状态 | **暂不考虑**。假设数据总是合法的 |

---

## 二、数据结构（最终版）

### 2.1 LogEntry 接口

```typescript
interface LogEntry {
  id: string                    // 唯一标识
  type: 'point' | 'period'      // 类型：时间点/时间段
  startTime: string             // 开始时间，格式 "HH:MM"
  endTime: string               // 结束时间，point类型为空字符串
  content: string               // 内容（不允许空，不允许特殊字符）
  tags: string[]                // 标签数组
  parentId?: string             // 父条目ID，根级为undefined
  level: number                 // 层级 0-2
  isPeriodStart: boolean        // 是否是时间段起点
  collapsed?: boolean           // 是否折叠（仅对有时间段的起点有效）
  createdAt: number             // 创建时间戳（用于同时间排序）
}
```

### 2.2 数据验证规则

```typescript
// 创建条目时验证
const validateNewEntry = (entry: Partial<LogEntry>): { valid: boolean; error?: string } => {
  // 内容不能为空
  if (!entry.content || entry.content.trim() === '') {
    return { valid: false, error: '内容不能为空' }
  }
  
  // 内容不能包含特殊字符
  const forbiddenChars = /[#*_`\[\]()>]/g
  if (forbiddenChars.test(entry.content)) {
    return { valid: false, error: '内容不能包含特殊字符 # * _ ` [ ] ( ) >' }
  }
  
  // 时间格式验证
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
  if (!timeRegex.test(entry.startTime)) {
    return { valid: false, error: '时间格式错误' }
  }
  
  // 跨天验证
  if (entry.type === 'period' && entry.endTime) {
    if (entry.endTime < entry.startTime) {
      return { valid: false, error: '不支持跨天时间段' }
    }
  }
  
  // 层级验证
  if (entry.level !== undefined && (entry.level < 0 || entry.level > 2)) {
    return { valid: false, error: '层级必须在0-2之间' }
  }
  
  return { valid: true }
}
```

---

## 三、交互设计（最终版）

### 3.1 添加条目流程

```
1. 用户输入内容
2. 点击"添加"按钮
3. 验证内容：
   - 不能为空
   - 不能包含特殊字符
4. 获取当前时间 HH:MM
5. 创建条目：
   - type='point'
   - level=0
   - createdAt=Date.now()
6. 按时间排序（时间相同按createdAt排序）
7. 清空输入框
```

### 3.2 创建时间段流程

```
1. 用户点击"创建段"按钮
2. 检查：
   - 当前条目level < 2
   - 当前时间不晚于23:59（预留1分钟）
3. 弹出内容输入框（必须输入）
4. 用户输入内容并确认
5. 验证内容（同上）
6. 记录当前时间作为endTime
7. 创建条目：
   - type='period'
   - startTime=父条目时间
   - endTime=当前时间
   - parentId=父条目id
   - level=父条目level + 1
   - isPeriodStart=false
8. 更新父条目isPeriodStart=true
9. 添加到撤销队列
```

### 3.3 删除条目流程

```
1. 用户点击"×"按钮
2. 查找所有子条目（递归）
3. 弹出确认对话框：
   "确定删除此条目？将同时删除N个子条目。"
4. 用户确认后：
   - 保存被删除条目到撤销队列
   - 执行删除
   - 更新父条目isPeriodStart状态
5. 如果是删除中间节点：
   - 子条目的parentId改为当前条目的parentId
   - 子条目的level减1
```

### 3.4 编辑时间流程

```
1. 用户点击时间文本
2. 显示time input
3. 用户修改时间
4. 验证：
   - 不能早于父条目时间
   - 不能晚于子条目时间
   - 如果是period类型，endTime不能早于startTime
   - 不能跨天（endTime >= startTime）
5. 验证通过则保存并重新排序
6. 验证失败显示错误提示
```

### 3.5 折叠/展开流程

```
1. 用户点击折叠按钮（▼/▶）
2. 切换entry.collapsed状态
3. 保存到localStorage
4. 重新计算可见条目

// 折叠计数计算
const getHiddenCount = (entry: LogEntry): number => {
  let count = 0
  const children = entries.filter(e => e.parentId === entry.id)
  for (const child of children) {
    count++  // 直接子条目
    if (child.isPeriodStart && !child.collapsed) {
      count += getHiddenCount(child)  // 递归计算孙条目
    }
  }
  return count
}
```

### 3.6 撤销流程

```
// 撤销队列（最多10步）
const undoStack: UndoAction[] = []
const MAX_UNDO = 10

// 记录操作
const recordAction = (action: UndoAction) => {
  undoStack.push(action)
  if (undoStack.length > MAX_UNDO) {
    undoStack.shift()  // 移除最旧的操作
  }
}

// 撤销
const undo = () => {
  if (undoStack.length === 0) return
  
  const action = undoStack.pop()
  
  if (action.type === 'create_period') {
    // 删除创建的条目
    entries = entries.filter(e => e.id !== action.entryId)
    // 更新父条目状态
    updateParentStatus(action.parentId)
  } else if (action.type === 'delete') {
    // 恢复删除的条目
    entries.push(...action.deletedEntries)
    sortEntries()
  }
}

// Ctrl+Z 快捷键
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault()
    undo()
  }
})
```

### 3.7 导出流程

```
1. 用户点击"导出"按钮
2. 验证：无空内容条目（理论上不应该有）
3. 生成Markdown
4. 触发下载

// Markdown生成
const generateMarkdown = (): string => {
  let md = `# 日志 ${date}\n\n## 时间记录\n\n`
  
  const buildTree = (parentId?: string, indent: number = 0): string => {
    let result = ''
    const children = sortedEntries.filter(e => e.parentId === parentId)
    
    for (const entry of children) {
      const prefix = '  '.repeat(indent) + '- '
      const timeStr = entry.type === 'period' && !entry.isPeriodStart
        ? `${entry.startTime} - ${entry.endTime}`
        : entry.startTime
      
      // 转义内容（虽然输入时已经过滤）
      const escapedContent = entry.content
        .replace(/\\/g, '\\\\')
        .replace(/\|/g, '\\|')
      
      result += `${prefix}${timeStr} ${escapedContent}\n`
      
      if (entry.isPeriodStart && !entry.collapsed) {
        result += buildTree(entry.id, indent + 1)
      }
    }
    
    return result
  }
  
  md += buildTree()
  
  // 统计
  const periodCount = entries.filter(e => e.type === 'period').length
  const pointCount = entries.filter(e => e.type === 'point').length
  
  md += `\n## 统计\n\n`
  md += `- 总条目数: ${entries.length}\n`
  md += `- 时间段数: ${periodCount}\n`
  md += `- 时间点数: ${pointCount}\n`
  
  return md
}
```

---

## 四、组件设计（最终版）

### 4.1 组件清单

| 组件名 | 文件路径 | 说明 |
|--------|----------|------|
| LogEditor | `src/components/log/LogEditor.vue` | 主编辑组件 |
| LogEntryItem | `src/components/log/LogEntryItem.vue` | 单条条目组件 |
| DeleteConfirmDialog | `src/components/log/DeleteConfirmDialog.vue` | 删除确认对话框 |
| UndoToast | `src/components/log/UndoToast.vue` | 撤销提示条 |
| PeriodContentInput | `src/components/log/PeriodContentInput.vue` | 时间段内容输入弹窗 |

### 4.2 新增组件：DeleteConfirmDialog.vue

```vue
<script setup lang="ts">
const props = defineProps<{
  visible: boolean
  entryContent: string
  childCount: number
}>()

defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <div v-if="visible" class="delete-confirm-overlay">
    <div class="delete-confirm-dialog">
      <h3 class="title">确认删除</h3>
      <p class="message">
        确定删除 "{{ entryContent }}"？
        <span v-if="childCount > 0" class="warning">
          将同时删除 {{ childCount }} 个子条目。
        </span>
      </p>
      <div class="actions">
        <button class="cancel-btn" @click="$emit('cancel')">取消</button>
        <button class="confirm-btn" @click="$emit('confirm')">删除</button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.delete-confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.delete-confirm-dialog {
  background: white;
  border-radius: 12px;
  padding: 24px;
  min-width: 320px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.title {
  margin: 0 0 16px;
  font-size: 18px;
  color: #303133;
}

.message {
  margin: 0 0 24px;
  color: #606266;
  line-height: 1.6;
}

.warning {
  color: #F56C6C;
  font-weight: 500;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.cancel-btn {
  padding: 8px 20px;
  background: #f5f5f5;
  border: none;
  border-radius: 6px;
  color: #606266;
  cursor: pointer;
}

.confirm-btn {
  padding: 8px 20px;
  background: #F56C6C;
  border: none;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  
  &:hover {
    background: #f78989;
  }
}
</style>
```

### 4.3 新增组件：PeriodContentInput.vue

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  confirm: [content: string]
  cancel: []
}>()

const content = ref('')
const error = ref('')

watch(() => props.visible, (newVal) => {
  if (newVal) {
    content.value = ''
    error.value = ''
  }
})

const validateAndConfirm = () => {
  const trimmed = content.value.trim()
  
  if (!trimmed) {
    error.value = '内容不能为空'
    return
  }
  
  const forbiddenChars = /[#*_`\[\]()>]/g
  if (forbiddenChars.test(trimmed)) {
    error.value = '不能包含特殊字符 # * _ ` [ ] ( ) >'
    return
  }
  
  emit('confirm', trimmed)
}

const handleCancel = () => {
  content.value = ''
  error.value = ''
  emit('cancel')
}
</script>

<template>
  <div v-if="visible" class="content-input-overlay">
    <div class="content-input-dialog">
      <h3 class="title">创建时间段</h3>
      <p class="desc">请输入时间段的内容</p>
      <input
        v-model="content"
        type="text"
        class="content-input"
        placeholder="例如：写作业..."
        @keyup.enter="validateAndConfirm"
      />
      <p v-if="error" class="error">{{ error }}</p>
      <div class="actions">
        <button class="cancel-btn" @click="handleCancel">取消</button>
        <button class="confirm-btn" @click="validateAndConfirm">确认</button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.content-input-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.content-input-dialog {
  background: white;
  border-radius: 12px;
  padding: 24px;
  min-width: 360px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.title {
  margin: 0 0 8px;
  font-size: 18px;
  color: #303133;
}

.desc {
  margin: 0 0 16px;
  color: #909399;
  font-size: 14px;
}

.content-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
  
  &:focus {
    outline: none;
    border-color: #E83E8C;
  }
}

.error {
  margin: 8px 0 0;
  color: #F56C6C;
  font-size: 12px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

.cancel-btn {
  padding: 8px 20px;
  background: #f5f5f5;
  border: none;
  border-radius: 6px;
  color: #606266;
  cursor: pointer;
}

.confirm-btn {
  padding: 8px 20px;
  background: #E83E8C;
  border: none;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  
  &:hover {
    background: #d63384;
  }
}
</style>
```

---

## 五、实现计划（最终版）

### Phase 1: 基础架构（2天）
- [ ] 修改 types/index.ts，添加新字段
- [ ] 创建数据验证工具函数
- [ ] 重写 LogEditor.vue 基础框架
- [ ] 实现添加条目（含内容验证）
- [ ] 实现导出功能

### Phase 2: 核心功能（3天）
- [ ] 创建 LogEntryItem.vue
- [ ] 实现层级渲染和颜色区分
- [ ] 实现连接线渲染
- [ ] 实现"创建段"功能（含输入弹窗）
- [ ] 实现删除功能（含确认对话框）
- [ ] 实现级联删除和子条目提升

### Phase 3: 高级功能（2天）
- [ ] 实现折叠/展开功能
- [ ] 实现折叠状态持久化（localStorage）
- [ ] 实现撤销队列（最多10步）
- [ ] 实现时间编辑和验证
- [ ] 添加 Ctrl+Z 快捷键

### Phase 4: 测试优化（1天）
- [ ] 边界情况测试
- [ ] 性能测试
- [ ] Bug修复

---

## 六、localStorage 存储结构

```typescript
// 折叠状态存储
interface CollapsedState {
  [logId: string]: {
    [entryId: string]: boolean  // true表示折叠
  }
}

// 存储key
const STORAGE_KEY = 'vigaplanner_log_collapsed'

// 使用示例
const saveCollapsedState = (logId: string, entryId: string, collapsed: boolean) => {
  const state: CollapsedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  if (!state[logId]) state[logId] = {}
  state[logId][entryId] = collapsed
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const loadCollapsedState = (logId: string): Record<string, boolean> => {
  const state: CollapsedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  return state[logId] || {}
}
```

---

## 七、验证清单

开发完成后，验证以下边界情况：

- [ ] 23:59创建段，系统正确处理
- [ ] 同一分钟创建多个条目，排序正确
- [ ] 尝试创建第4层，按钮不显示
- [ ] 删除有3个子条目的父条目，确认框显示"3个"
- [ ] 删除中间节点，子节点正确提升
- [ ] 折叠父条目，计数正确
- [ ] 输入 `#标题`，提示特殊字符错误
- [ ] 连续操作11次，只能撤销最近10次
- [ ] 刷新页面，折叠状态保持
- [ ] 导出Markdown，格式正确

---

**文档版本**: V4（最终确认版）  
**最后更新**: 2026-04-10  
**状态**: 待开发
