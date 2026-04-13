# VigaPlanner 功能增强实现计划

## 概述
本计划包含三个主要功能增强：
1. 混合型完成条件达成后的日期处理
2. 右键任务菜单功能
3. 积分显示顺序调整

---

## 功能一：混合型完成条件达成后的日期处理

### 需求分析
- **任务详细视图**：当混合型任务的完成条件勾选后，应该实时删去后续日期；取消勾选后又可以实时恢复
- **规划视图**：完成条件之后的日期应该不显示

### 实现步骤

#### 1.1 修改 TaskDetail.vue
**文件**: `src/components/task/TaskDetail.vue`

**修改点**:
- 在 `handleSave` 函数中，当 `conditionMet` 变化时，需要实时更新任务的 `endTime`
- 当勾选完成条件时，将 `endTime` 设置为当前选中日期
- 当取消勾选时，恢复 `originalEndTime`

**具体实现**:
```typescript
// 在 handleSave 函数中，需要先判断 conditionMet 的变化
// 如果 conditionMet 从 false 变为 true，更新 endTime
// 如果 conditionMet 从 true 变为 false，恢复 originalEndTime
```

**关键代码位置**: L206-L260 (handleSave 函数)

#### 1.2 修改 TaskWeeklyView.vue
**文件**: `src/components/task/TaskWeeklyView.vue`

**修改点**:
- 在 `shouldShowTaskOnDate` 函数中，对于混合型任务，如果已完成，只显示到完成日期
- 在 `getTasksForDate` 函数中，过滤掉完成条件达成后的日期

**具体实现**:
```typescript
// 修改 shouldShowTaskOnDate 函数
// 对于 hybrid 类型，检查是否已完成以及日期是否在完成日期之后
```

**关键代码位置**: L74-L83 (shouldShowTaskOnDate 函数)

#### 1.3 修改 task.ts (store)
**文件**: `src/stores/task.ts`

**修改点**:
- 添加一个新函数 `getTaskCompletionDate` 来获取混合型任务的完成日期
- 修改 `shouldShowTaskOnDate` 函数，考虑完成日期

**具体实现**:
```typescript
function getTaskCompletionDate(taskId: string): string | null {
  const task = tasks.value.find(t => t.id === taskId)
  if (!task || task.completionType !== 'hybrid') return null
  
  const completedRecord = records.value.find(r => 
    r.taskId === taskId && r.conditionMet === true
  )
  
  return completedRecord ? completedRecord.date : null
}
```

**关键代码位置**: L114-L131 (shouldShowTaskOnDate 函数)

---

## 功能二：右键任务菜单功能

### 需求分析
右键任务卡片时，显示一个上下文菜单，包含以下选项：
1. 删除任务
2. 重命名
3. 换任务分类
4. 写任务详情
5. 重新给予总积分
6. 修改评分维度的权重
7. 新增评分维度
8. 添加描述

### 实现步骤

#### 2.1 创建右键菜单组件
**新文件**: `src/components/common/ContextMenu.vue`

**功能**:
- 显示一个浮动的上下文菜单
- 支持多个菜单项
- 点击外部自动关闭
- 支持图标和文字

**组件结构**:
```vue
<template>
  <div class="context-menu" :style="{ left: x + 'px', top: y + 'px' }">
    <div v-for="item in items" :key="item.action" class="menu-item" @click="handleClick(item)">
      <span class="menu-icon">{{ item.icon }}</span>
      <span class="menu-label">{{ item.label }}</span>
    </div>
  </div>
</template>
```

#### 2.2 创建任务编辑模态框
**新文件**: `src/components/task/TaskEditModal.vue`

**功能**:
- 编辑任务名称
- 编辑任务描述
- 修改任务分类
- 修改总积分
- 编辑评分维度（权重、新增、删除）
- 保存和取消按钮

**组件结构**:
- 复用 TaskCreateForm.vue 的部分逻辑
- 支持编辑模式
- 提交时更新任务

#### 2.3 修改 TaskCard.vue
**文件**: `src/components/task/TaskCard.vue`

**修改点**:
- 修改 `handleContextMenu` 函数，不再直接触发删除
- 发出 `contextmenu` 事件，传递任务和鼠标位置
- 添加右键菜单的显示逻辑

**具体实现**:
```typescript
function handleContextMenu(e: MouseEvent) {
  e.preventDefault()
  emit('contextmenu', props.task, { x: e.clientX, y: e.clientY })
}
```

**关键代码位置**: L69-L72 (handleContextMenu 函数)

#### 2.4 修改 TaskView.vue
**文件**: `src/views/TaskView.vue`

**修改点**:
- 添加右键菜单的状态管理
- 添加任务编辑模态框的状态管理
- 处理右键菜单的各种操作

**具体实现**:
```typescript
const showContextMenu = ref(false)
const contextMenuPosition = ref({ x: 0, y: 0 })
const contextMenuTask = ref<Task | null>(null)
const showEditModal = ref(false)
const taskToEdit = ref<Task | null>(null)

function handleTaskContextMenu(task: Task, position: { x: number, y: number }) {
  contextMenuTask.value = task
  contextMenuPosition.value = position
  showContextMenu.value = true
}

function handleMenuAction(action: string) {
  switch (action) {
    case 'delete':
      taskToDelete.value = contextMenuTask.value
      showDeleteConfirm.value = true
      break
    case 'rename':
    case 'edit':
      taskToEdit.value = contextMenuTask.value
      showEditModal.value = true
      break
    // ... 其他操作
  }
  showContextMenu.value = false
}
```

#### 2.5 修改 task.ts (store)
**文件**: `src/stores/task.ts`

**修改点**:
- 确保 `updateTask` 函数可以更新所有任务属性
- 添加积分重新计算的功能（当总积分改变时）

**具体实现**:
```typescript
function updateTaskWithRecalculation(id: string, updates: Partial<Task>) {
  const task = tasks.value.find(t => t.id === id)
  if (!task) return
  
  // 如果总积分改变，需要重新计算所有记录的积分
  if (updates.totalPoints && updates.totalPoints !== task.totalPoints) {
    const records = getTaskRecords(id)
    const totalDays = getTaskDates(task).length
    const pointsPerDay = updates.totalPoints / totalDays
    
    records.forEach(r => {
      const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
      const newPoints = pointsPerDay * scoreRatio
      updateRecordPoints(r.id, newPoints)
    })
  }
  
  updateTask(id, updates)
}
```

---

## 功能三：积分显示顺序调整

### 需求分析
- 在 TaskCard.vue 中，将获得积分显示在前面并强调
- 总积分显示在后面，不用强调

### 实现步骤

#### 3.1 修改 TaskCard.vue
**文件**: `src/components/task/TaskCard.vue`

**修改点**:
- 调整模板中的积分显示顺序
- 修改样式，强调获得积分

**具体实现**:
```vue
<!-- 原来的顺序 -->
<div class="task-points">
  <span class="total-points">{{ task.totalPoints }}分</span>
  <span class="earned-points">/ {{ pointsDisplay }}分</span>
</div>

<!-- 修改后的顺序 -->
<div class="task-points">
  <span class="earned-points">{{ pointsDisplay }}分</span>
  <span class="total-points">/ {{ task.totalPoints }}分</span>
</div>
```

**样式修改**:
```scss
.earned-points {
  font-weight: 600;
  color: $sakura;
  font-size: $font-size-base;
}

.total-points {
  font-size: $font-size-sm;
  color: $gray-500;
}
```

**关键代码位置**: L99-L102 (模板), L223-L231 (样式)

---

## 实现顺序

### 阶段一：基础功能（优先级高）
1. ✅ 功能三：积分显示顺序调整（最简单，快速见效）
2. ✅ 功能一：混合型完成条件日期处理（核心功能）

### 阶段二：增强功能（优先级中）
3. ✅ 功能二：右键菜单组件创建
4. ✅ 功能二：任务编辑模态框创建
5. ✅ 功能二：集成到 TaskView

### 阶段三：测试和优化
6. ✅ 测试所有功能
7. ✅ 修复可能的 bug
8. ✅ 优化用户体验

---

## 技术要点

### 1. 响应式更新
- 使用 Vue 3 的响应式系统确保数据变化时 UI 实时更新
- 使用 computed 属性计算派生状态

### 2. 积分重新计算
- 当任务总积分改变时，需要重新计算所有记录的积分
- 确保用户总积分同步更新

### 3. 日期处理
- 使用 date-fns 或自定义工具函数处理日期
- 确保日期比较和格式化的正确性

### 4. 用户体验
- 右键菜单需要平滑的动画效果
- 编辑模态框需要良好的表单验证
- 所有操作需要明确的反馈

---

## 风险和注意事项

### 1. 数据一致性
- 修改积分时需要确保所有相关数据同步更新
- 混合型任务完成条件变化时，需要正确处理日期范围

### 2. 性能优化
- 避免不必要的重新计算
- 使用防抖处理频繁的操作

### 3. 边界情况
- 处理任务没有记录的情况
- 处理日期范围为空的情况
- 处理积分权重总和不为1的情况

---

## 完成后验证

### 功能一验证
- [ ] 混合型任务勾选完成条件后，后续日期在规划视图中不显示
- [ ] 取消勾选后，日期恢复正常显示
- [ ] 任务详细视图中，完成条件勾选后日期实时更新

### 功能二验证
- [ ] 右键任务卡片显示菜单
- [ ] 删除任务功能正常
- [ ] 重命名功能正常
- [ ] 修改分类功能正常
- [ ] 编辑详情功能正常
- [ ] 修改总积分功能正常，积分重新计算正确
- [ ] 修改评分维度权重功能正常
- [ ] 新增评分维度功能正常
- [ ] 添加描述功能正常

### 功能三验证
- [ ] TaskCard 中获得积分显示在前面
- [ ] 获得积分有强调样式
- [ ] 总积分显示在后面，样式不强调

---

## 后续优化建议

1. **添加撤销功能**: 允许用户撤销最近的操作
2. **批量操作**: 支持批量修改任务属性
3. **快捷键支持**: 为常用操作添加快捷键
4. **数据导出**: 支持导出任务数据
5. **主题定制**: 允许用户自定义界面主题
