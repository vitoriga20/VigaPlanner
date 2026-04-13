# 混合型任务积分修复计划

## 问题描述

1. **完成条件后的日期应删除**：混合型任务完成条件达成后，之后的日期应该被删除
2. **积分计算有误**：完成条件达成时，需要重新计算之前所有记录的积分
3. **取消完成条件需恢复日期**：用户取消勾选"完成条件"时，应恢复原来的日期范围

## 解决方案

### 核心逻辑

- **完成条件达成前**：按持续型计算（总积分/总天数）
- **完成条件达成时**：
  1. 保存原始结束日期到 `originalEndTime`
  2. 更新任务的结束日期为当前评分日期（删除之后的日期）
  3. 重新计算所有历史记录的积分（总积分/实际完成天数）
  4. 更新用户积分差额
- **取消完成条件时**：
  1. 恢复原始结束日期
  2. 重新计算积分（恢复到总积分/总天数）

### 数据模型修改

在 Task 类型中添加：

```typescript
interface Task {
  // ... 现有字段
  originalEndTime?: string  // 保存原始结束日期，用于恢复
}
```

### 实现步骤

#### Step 1: 修改 TaskDetail.vue - handleSave 函数

```typescript
function handleSave() {
  // ... 现有计算逻辑
  
  // 混合型任务特殊处理
  if (props.task.completionType === 'hybrid') {
    const wasConditionMet = props.task.records?.some(r => r.conditionMet)
    
    if (conditionMet.value && !wasConditionMet) {
      // 首次达成完成条件
      // 1. 保存原始结束日期
      const originalEndTime = props.task.endTime
      
      // 2. 更新任务：保存原始日期，设置新结束日期
      taskStore.updateTask(props.task.id, {
        originalEndTime,
        endTime: selectedDate.value
      })
      
      // 3. 重新计算所有记录积分
      recalculateAllRecords()
      
    } else if (!conditionMet.value && wasConditionMet) {
      // 取消完成条件
      // 1. 恢复原始结束日期
      if (props.task.originalEndTime) {
        taskStore.updateTask(props.task.id, {
          endTime: props.task.originalEndTime
        })
      }
      
      // 2. 重新计算积分（恢复到按总天数）
      recalculateAllRecordsWithTotalDays()
    }
  }
  
  // ... 保存记录逻辑
}

function recalculateAllRecords() {
  const allRecords = taskStore.getTaskRecords(props.task.id)
  const finalDays = allRecords.length + 1
  const pointsPerDay = props.task.totalPoints / finalDays
  
  let totalOldPoints = 0
  let totalNewPoints = 0
  
  allRecords.forEach(r => {
    totalOldPoints += r.points
    const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
    const newPoints = pointsPerDay * scoreRatio
    taskStore.updateRecordPoints(r.id, newPoints)
    totalNewPoints += newPoints
  })
  
  userStore.addPoints(totalNewPoints - totalOldPoints)
}

function recalculateAllRecordsWithTotalDays() {
  const allRecords = taskStore.getTaskRecords(props.task.id)
  const totalDays = taskDates.value.length  // 恢复后的总天数
  const pointsPerDay = props.task.totalPoints / totalDays
  
  let totalOldPoints = 0
  let totalNewPoints = 0
  
  allRecords.forEach(r => {
    totalOldPoints += r.points
    const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
    const newPoints = pointsPerDay * scoreRatio
    taskStore.updateRecordPoints(r.id, newPoints)
    totalNewPoints += newPoints
  })
  
  userStore.addPoints(totalNewPoints - totalOldPoints)
}
```

#### Step 2: 修改 Task 类型

```typescript
// src/types/task.ts
export interface Task {
  // ... 现有字段
  originalEndTime?: string  // 混合型任务保存的原始结束日期
}
```

#### Step 3: 修改 taskDates 计算逻辑

TaskDetail.vue 中的 `taskDates` 需要实时反映当前的日期范围：

```typescript
const taskDates = computed(() => {
  const dates: string[] = []
  const start = new Date(props.task.startTime)
  const end = new Date(props.task.endTime || props.task.startTime)
  while (start <= end) {
    dates.push(formatDate(start, 'YYYY-MM-DD'))
    start.setDate(start.getDate() + 1)
  }
  return dates
})
```

### 文件修改清单

| 文件 | 修改内容 |
|------|----------|
| `src/types/task.ts` | 添加 `originalEndTime` 字段 |
| `src/components/task/TaskDetail.vue` | 修改 handleSave，处理完成条件的勾选/取消 |
| `docs/design.md` | 更新日志 v2.5.2 |

### 积分计算公式

**完成条件达成前 / 取消完成条件后**：
```
每次积分 = (总积分 / 总天数) × 维度评分比例
```

**完成条件达成后**：
```
每次积分 = (总积分 / 实际完成天数) × 维度评分比例
```

### 状态流转

```
[未完成] --勾选完成条件--> [已完成]
    ↑                          |
    |-------取消完成条件--------|
```

- 勾选完成条件：保存原始日期 → 缩短日期范围 → 重算积分
- 取消完成条件：恢复原始日期 → 恢复日期范围 → 重算积分

## 版本信息

- 版本号：v2.5.2
- 更新内容：混合型任务积分修复（支持取消完成条件恢复日期）
