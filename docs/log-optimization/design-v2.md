# 日志功能优化设计文档 V2

## 概述

基于V1文档和用户反馈，本次优化改进了时间段管理、视觉设计和交互体验。

## 需求变更汇总

| 序号 | 变更内容 | 优先级 |
|------|----------|--------|
| 1 | 时间段折叠/展开功能 | 高 |
| 2 | 时间段颜色区分（层级+起止时间） | 高 |
| 3 | 撤销功能 | 中 |
| 4 | 明确"此刻"为点击时间 | - |
| 5 | endTime使用点击时间（非保存时间） | - |
| 6 | 最多支持3层嵌套 | - |
| 7 | 时间编辑限制（不能晚于子段） | 高 |
| 8 | Markdown导出格式 | - |
| 9 | 点击"创建段"按钮触发（非点击条目） | - |
| 10 | 先用原生时间输入，后续优化滚轮 | - |

## 详细设计

### 1. 数据结构

```typescript
interface LogEntry {
  id: string
  type: 'point' | 'period'
  startTime: string      // 格式: "HH:MM"
  endTime: string        // 格式: "HH:MM"，point类型为空
  content: string
  tags: string[]
  parentId?: string      // 父条目ID，用于嵌套关系
  level: number          // 层级 0-2（最多3层：0,1,2）
  collapsed?: boolean    // 是否折叠（仅对时间段起点有效）
  isPeriodStart: boolean // 是否是时间段起点（用于颜色区分）
}
```

### 2. 时间段层级与颜色系统

#### 层级定义
- **Level 0**: 根级条目，无父条目
- **Level 1**: 子条目，parentId指向Level 0
- **Level 2**: 孙条目，parentId指向Level 1

#### 颜色方案

**层级颜色（背景深浅）:**
```
Level 0: 背景 rgba(255, 255, 255, 0.6)  - 最浅
Level 1: 背景 rgba(255, 230, 235, 0.5)  - 浅粉
Level 2: 背景 rgba(255, 200, 210, 0.4)  - 较深粉
```

**起止时间颜色（文字颜色）:**
```
时间段起点 (isPeriodStart=true):  文字色 #E83E8C  - 深粉（强调）
时间段终点 (type='period', isPeriodStart=false): 文字色 #F56C6C  - 红粉
普通时间点 (type='point'):        文字色 #606266  - 灰色
```

**视觉示例:**
```
┌─────────────────────────────────────────┐
│ 21:45 改项目                    [创建段] │  ← Level 0, 灰色
├─────────────────────────────────────────┤
│ │                                       │  ← 连接线
│ ├─ 21:47 写作业                 [创建段] │  ← Level 1, 深粉起点
│ │ │                                     │  ← 连接线
│ │ └─ 21:50 写完了               [创建段] │  ← Level 2, 红粉终点
│ │                                       │
│ └─ 21:52 休息                         │  ← Level 1, 灰色
├─────────────────────────────────────────┤
│ 22:00 新项目                    [创建段] │  ← Level 0
└─────────────────────────────────────────┘
```

### 3. 折叠/展开功能

**折叠规则:**
- 只有作为时间段起点的条目可以折叠
- 折叠后隐藏所有子条目（包括间接子条目）
- 显示折叠指示器（如 "[+3]" 表示隐藏了3个子条目）

**交互:**
- 点击条目左侧的折叠图标切换状态
- 折叠状态保存在 entry.collapsed 字段

**视觉:**
```
展开状态: ▼ 21:45 改项目
折叠状态: ▶ 21:45 改项目 [+3]
```

### 4. 创建时间段流程

**触发方式:**
- 点击条目右侧的 "创建段" 按钮
- 点击整个条目无效（避免误触）

**创建逻辑:**
```
1. 用户点击条目A的"创建段"按钮
2. 系统记录:
   - startTime = 条目A的时间
   - endTime = 当前点击时间（HH:MM）
   - parentId = 条目A.id
   - level = min(条目A.level + 1, 2)
   - isPeriodStart = false
3. 创建新条目B，type='period'
4. 设置条目A.isPeriodStart = true
5. 条目B显示为条目A的子条目
```

**层级限制:**
- Level 2的条目不显示"创建段"按钮
- 达到3层时无法继续创建子段

### 5. 撤销功能

**可撤销操作:**
- 创建时间段（误点时撤销）

**实现方案:**
```typescript
// 在 LogEditor 组件中
const lastAction = ref<{
  type: 'create_period'
  entryId: string
  parentId: string
  timestamp: number
} | null>(null)

// 创建时间段后记录
const createPeriod = (parentEntry: LogEntry) => {
  // ... 创建逻辑
  lastAction.value = {
    type: 'create_period',
    entryId: newEntry.id,
    parentId: parentEntry.id,
    timestamp: Date.now()
  }
}

// 撤销（5秒内有效）
const undo = () => {
  if (!lastAction.value) return
  if (Date.now() - lastAction.value.timestamp > 5000) {
    showMessage('已超过撤销时间')
    return
  }
  // 删除创建的条目
  removeEntry(lastAction.value.entryId)
  lastAction.value = null
}
```

**UI提示:**
- 创建时间段后显示 toast: "已创建时间段 [撤销]"
- 5秒后 toast 消失，无法撤销

### 6. 时间编辑限制

**约束条件:**
- 不能将时间修改为晚于任何子条目的开始时间
- 不能将时间修改为早于父条目的开始时间

**验证逻辑:**
```typescript
const canEditTime = (entry: LogEntry, newTime: string): boolean => {
  // 检查子条目
  const children = entries.value.filter(e => e.parentId === entry.id)
  for (const child of children) {
    if (newTime >= child.startTime) {
      return false // 不能晚于子条目
    }
  }
  
  // 检查父条目
  if (entry.parentId) {
    const parent = entries.value.find(e => e.id === entry.parentId)
    if (parent && newTime <= parent.startTime) {
      return false // 不能早于父条目
    }
  }
  
  return true
}
```

**错误提示:**
- 尝试非法修改时显示: "时间不能晚于子条目" 或 "时间不能早于父条目"

### 7. 导出功能

**导出格式:** Markdown

**导出按钮位置:**
```
[导出 ▼] [+ 今日日志]
```

**Markdown格式:**
```markdown
# 日志 2026-04-10

## 时间记录

- 21:45 改项目
  - 21:47 写作业
    - 21:50 写完了
  - 21:52 休息
- 22:00 新项目

## 统计

- 总条目数: 5
- 时间段数: 2
- 时间跨度: 21:45 - 22:00
```

**时间段表示:**
- 使用缩进表示层级
- 时间段终点用 `└─` 符号标识

### 8. 时间输入（第一阶段）

**使用原生输入:**
```vue
<input type="time" v-model="entry.startTime" />
```

**后续优化:**
- V3版本实现滚轮式时间选择器

## 组件设计

### LogEditor.vue 结构

```vue
<template>
  <div class="log-editor">
    <!-- 头部 -->
    <div class="editor-header">
      <h2>{{ log.date }}</h2>
      <div class="actions">
        <button @click="exportLog">导出</button>
        <button @click="$emit('close')">取消</button>
        <button @click="save">保存</button>
      </div>
    </div>
    
    <!-- 撤销提示 -->
    <div v-if="showUndo" class="undo-toast">
      已创建时间段
      <button @click="undo">撤销</button>
    </div>
    
    <!-- 条目列表 -->
    <div class="entries-list">
      <LogEntryItem
        v-for="entry in visibleEntries"
        :key="entry.id"
        :entry="entry"
        :level="entry.level"
        :has-children="hasChildren(entry)"
        :is-collapsed="isCollapsed(entry)"
        @toggle-collapse="toggleCollapse(entry)"
        @create-period="createPeriod(entry)"
        @edit-time="editTime(entry)"
        @delete="deleteEntry(entry)"
      />
    </div>
    
    <!-- 添加新条目 -->
    <div class="add-entry">
      <input v-model="newContent" placeholder="记录内容..." />
      <button @click="addEntry">添加</button>
    </div>
  </div>
</template>
```

### LogEntryItem.vue 组件（新增）

```vue
<template>
  <div 
    class="log-entry-item"
    :class="[`level-${level}`, { 'period-start': entry.isPeriodStart }]"
    :style="{ paddingLeft: `${level * 20 + 16}px` }"
  >
    <!-- 连接线和折叠按钮 -->
    <div class="connector">
      <button 
        v-if="hasChildren" 
        class="collapse-btn"
        @click="$emit('toggle-collapse')"
      >
        {{ isCollapsed ? '▶' : '▼' }}
      </button>
      <div v-else class="line"></div>
    </div>
    
    <!-- 时间 -->
    <div class="time" :class="timeClass">
      <input 
        v-if="isEditingTime"
        type="time"
        v-model="editTimeValue"
        @blur="saveTime"
        @keyup.enter="saveTime"
      />
      <span v-else @click="startEditTime">
        {{ entry.type === 'period' && !entry.isPeriodStart 
          ? `${entry.startTime} - ${entry.endTime}` 
          : entry.startTime }}
      </span>
    </div>
    
    <!-- 内容 -->
    <div class="content">{{ entry.content }}</div>
    
    <!-- 操作按钮 -->
    <div class="actions">
      <button 
        v-if="level < 2" 
        class="create-period-btn"
        @click="$emit('create-period')"
      >
        创建段
      </button>
      <button class="delete-btn" @click="$emit('delete')">×</button>
    </div>
    
    <!-- 折叠计数 -->
    <span v-if="isCollapsed && hiddenCount > 0" class="hidden-count">
      [+{{ hiddenCount }}]
    </span>
  </div>
</template>
```

## 样式规范

### 层级样式
```scss
.log-entry-item {
  // Level 0
  &.level-0 {
    background: rgba(255, 255, 255, 0.6);
  }
  
  // Level 1
  &.level-1 {
    background: rgba(255, 230, 235, 0.5);
  }
  
  // Level 2
  &.level-2 {
    background: rgba(255, 200, 210, 0.4);
  }
  
  // 时间段起点
  &.period-start .time {
    color: #E83E8C;
    font-weight: 600;
  }
  
  // 时间段终点
  &.period-end .time {
    color: #F56C6C;
  }
}

// 连接线
.connector {
  .line {
    width: 2px;
    height: 100%;
    background: linear-gradient(
      to bottom,
      rgba(232, 62, 140, 0.6),
      rgba(232, 62, 140, 0.2)
    );
  }
}
```

## 实现计划

### Phase 1: 基础功能
1. [ ] 修改数据结构，添加 parentId/level/isPeriodStart
2. [ ] 重写 LogEditor.vue 基础布局
3. [ ] 实现添加条目（自动生成当前时间）
4. [ ] 实现导出功能

### Phase 2: 时间段功能
5. [ ] 实现"创建段"按钮
6. [ ] 实现层级计算（最多3层）
7. [ ] 实现连接线渲染
8. [ ] 实现颜色区分

### Phase 3: 高级功能
9. [ ] 实现折叠/展开
10. [ ] 实现撤销功能
11. [ ] 实现时间编辑限制
12. [ ] 测试和优化

## 注意事项

1. **性能**: 条目多时使用虚拟滚动
2. **响应式**: 移动端适配
3. **数据迁移**: 旧数据默认 level=0, isPeriodStart=false
4. **快捷键**: Ctrl+Z 触发撤销
