# 混合型任务评分修复计划 v2.5.3

## 问题描述

1. **重新评分中取消完成条件后恢复日期**：混合型任务在重新评分时，如果取消勾选完成条件，需要恢复原来的日期
2. **实时显示积分变化**：混合型在评分时勾选完成条件，"已获积分"应该实时反映历史积分的变化
3. **"重新评分"改为"撤销评分"**：功能上"撤销评分"意味着删除当天的记录，用户并没有完成当天的任务

## 解决方案

### 问题1：重新评分中取消完成条件后恢复日期

当前代码已经处理了这种情况，但需要确认 `handleReScore` 中 `conditionMet` 的初始化逻辑。

**修改点**：
- 在 `handleReScore` 中，需要正确初始化 `conditionMet` 为当前记录的值
- 在 `handleSave` 中，当重新评分且取消完成条件时，需要恢复原始日期

### 问题2：实时显示积分变化

当用户勾选完成条件时，"已获积分"应该实时显示重新计算后的积分。

**修改 `totalEarnedPoints` 计算逻辑**：

```typescript
const totalEarnedPoints = computed(() => {
  const baseEarned = taskStore.getTotalEarnedPoints(props.task.id)
  
  // 如果是重新评分，减去当前记录的积分
  let earned = baseEarned
  if (isReScoring.value && currentRecord.value) {
    earned = baseEarned - currentRecord.value.points
  }
  
  // 如果是混合型且勾选了完成条件，需要重新计算历史积分
  if (props.task.completionType === 'hybrid' && conditionMet.value) {
    const allRecords = taskStore.getTaskRecords(props.task.id)
    const currentRecordCount = allRecords.filter(r => r.id !== currentRecord.value?.id).length
    const finalDays = currentRecordCount + 1 // 包括当前这条
    const pointsPerDay = props.task.totalPoints / finalDays
    
    // 重新计算历史记录的积分
    let recalculatedEarned = 0
    allRecords.forEach(r => {
      if (r.id !== currentRecord.value?.id) {
        const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
        recalculatedEarned += pointsPerDay * scoreRatio
      }
    })
    
    return recalculatedEarned
  }
  
  return earned
})
```

### 问题3："重新评分"改为"撤销评分"

**UI修改**：
- 将按钮文本从"重新评分"改为"撤销评分"

**功能修改**：
- 点击"撤销评分"后，弹出确认对话框
- 确认后删除当天记录，恢复积分
- 如果是混合型且该记录标记了完成条件，需要恢复原始日期并重新计算积分

**新增函数**：

```typescript
function handleUndoScore() {
  if (!currentRecord.value) return
  
  // 删除记录
  const oldPoints = currentRecord.value.points
  userStore.addPoints(-oldPoints)
  taskStore.deleteRecord(currentRecord.value.id)
  
  // 如果是混合型且该记录标记了完成条件
  if (props.task.completionType === 'hybrid' && currentRecord.value.conditionMet) {
    // 恢复原始日期
    if (props.task.originalEndTime) {
      taskStore.updateTask(props.task.id, {
        endTime: props.task.originalEndTime
      })
    }
    
    // 重新计算剩余记录的积分
    const remainingRecords = taskStore.getTaskRecords(props.task.id)
    const totalDays = getOriginalTotalDays()
    const pointsPerDay = props.task.totalPoints / totalDays
    
    let totalOldPoints = 0
    let totalNewPoints = 0
    
    remainingRecords.forEach(r => {
      totalOldPoints += r.points
      const scoreRatio = r.dimensions.reduce((sum, d) => sum + d.weight * (d.score / 100), 0)
      const newPoints = pointsPerDay * scoreRatio
      taskStore.updateRecordPoints(r.id, newPoints)
      totalNewPoints += newPoints
    })
    
    userStore.addPoints(totalNewPoints - totalOldPoints)
  }
  
  emit('close')
}
```

## 文件修改清单

| 文件 | 修改内容 |
|------|----------|
| `src/components/task/TaskDetail.vue` | 修改 `totalEarnedPoints` 计算逻辑，添加 `handleUndoScore` 函数，修改按钮文本 |
| `docs/design.md` | 更新日志 v2.5.3 |

## 实现步骤

### Step 1: 修改 `totalEarnedPoints` 计算逻辑

实时反映勾选完成条件后的积分变化。

### Step 2: 添加 `handleUndoScore` 函数

处理撤销评分的逻辑，包括：
- 删除记录
- 恢复积分
- 恢复原始日期（如果是混合型且该记录标记了完成条件）
- 重新计算剩余记录的积分

### Step 3: 修改 UI

- 将"重新评分"按钮改为"撤销评分"
- 点击后弹出确认对话框

### Step 4: 更新日志

生成 v2.5.3 更新日志。

## 版本信息

- 版本号：v2.5.3
- 更新内容：混合型任务评分修复（实时积分显示、撤销评分功能）
