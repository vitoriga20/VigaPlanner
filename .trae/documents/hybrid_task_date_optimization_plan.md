# 混合型任务日期实时更新优化计划

## 需求分析

用户要求：
1. **任务详情视图**：混合型任务的日期可以根据是否勾选完成条件而实时删去或恢复
2. **规划视图**：混合型完成条件勾选后的日期一律删除，撤销后恢复
3. **撤销功能**：确保撤销评分后可以正确恢复日期

## 当前实现分析

### 已有功能
1. ✅ TaskDetail.vue 中有 watch conditionMet 的逻辑，会实时更新 endTime
2. ✅ TaskWeeklyView.vue 中有 shouldShowTaskOnDate 函数，会过滤完成日期之后的日期
3. ✅ handleUndoScore 函数会恢复 originalEndTime

### 存在的问题
1. **任务详情日历显示**：taskDates 基于 props.task.endTime，但可能没有实时响应变化
2. **规划视图日期过滤**：getTaskCompletionDate 只返回第一个 conditionMet === true 的记录，可能不准确
3. **撤销后的状态同步**：撤销评分后，需要确保所有相关状态都正确更新

## 实现步骤

### 步骤一：优化任务详情视图的日期显示

**文件**：`src/components/task/TaskDetail.vue`

**问题**：
- taskDates 计算属性基于 props.task.endTime
- 需要确保当 conditionMet 变化时，taskDates 能实时响应

**修改点**：
1. 确保 taskDates 正确响应 props.task.endTime 的变化
2. 在日历组件中正确显示过滤后的日期

**具体实现**：
```typescript
const taskDates = computed(() => {
  const dates: string[] = []
  const start = new Date(props.task.startTime)
  
  // 使用 originalEndTime 作为基准，如果没有则使用 endTime
  const endDate = props.task.originalEndTime || props.task.endTime
  const end = new Date(endDate || props.task.startTime)
  
  while (start <= end) {
    dates.push(formatDate(start, 'YYYY-MM-DD'))
    start.setDate(start.getDate() + 1)
  }
  
  // 如果已完成，只显示到完成日期
  if (props.task.completionType === 'hybrid' && conditionMet.value) {
    const completionDate = selectedDate.value
    return dates.filter(d => d <= completionDate)
  }
  
  return dates
})
```

### 步骤二：优化规划视图的日期过滤

**文件**：`src/components/task/TaskWeeklyView.vue`

**问题**：
- shouldShowTaskOnDate 依赖于 getTaskCompletionDate
- 需要确保 getTaskCompletionDate 返回正确的完成日期

**修改点**：
- 保持当前实现，确保 getTaskCompletionDate 正确工作

**验证点**：
- 当任务完成条件勾选时，后续日期不显示
- 当撤销评分时，日期恢复正常显示

### 步骤三：优化 getTaskCompletionDate 函数

**文件**：`src/stores/task.ts`

**问题**：
- 当前只返回第一个 conditionMet === true 的记录
- 需要考虑撤销评分的情况

**修改点**：
- 保持当前实现，因为撤销评分会删除记录
- 确保当记录被删除时，getTaskCompletionDate 返回 null

**验证逻辑**：
```typescript
function getTaskCompletionDate(taskId: string): string | null {
  const task = tasks.value.find(t => t.id === taskId)
  if (!task || task.completionType !== 'hybrid') return null
  
  // 查找最新的 conditionMet === true 的记录
  const completedRecords = records.value
    .filter(r => r.taskId === taskId && r.conditionMet === true)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  
  return completedRecords.length > 0 ? completedRecords[0].date : null
}
```

### 步骤四：优化撤销评分功能

**文件**：`src/components/task/TaskDetail.vue`

**问题**：
- 撤销评分时需要正确恢复 originalEndTime
- 需要确保所有相关状态都正确更新

**修改点**：
1. 撤销评分时，检查是否还有其他 conditionMet === true 的记录
2. 如果没有，恢复 originalEndTime
3. 如果有，保持当前 endTime

**具体实现**：
```typescript
function handleUndoScore() {
  if (!currentRecord.value) return
  
  const oldPoints = currentRecord.value.points
  userStore.addPoints(-oldPoints)
  taskStore.deleteRecord(currentRecord.value.id)
  
  if (props.task.completionType === 'hybrid' && currentRecord.value.conditionMet) {
    // 检查是否还有其他 conditionMet === true 的记录
    const remainingRecords = taskStore.getTaskRecords(props.task.id)
    const hasOtherConditionMet = remainingRecords.some(r => r.conditionMet)
    
    if (!hasOtherConditionMet && props.task.originalEndTime) {
      // 没有其他完成条件，恢复原始日期
      taskStore.updateTask(props.task.id, {
        endTime: props.task.originalEndTime
      })
    }
    
    // 重新计算积分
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

### 步骤五：确保日历组件正确响应日期变化

**文件**：`src/components/task/TaskCalendarMini.vue`

**问题**：
- 日历组件需要正确响应 dates 属性的变化

**修改点**：
- 确保 TaskCalendarMini 组件能正确响应 props.dates 的变化
- 当 dates 变化时，重新渲染日历

## 验证清单

### 任务详情视图验证
- [ ] 混合型任务勾选完成条件后，日历中的后续日期实时消失
- [ ] 取消勾选完成条件后，日历中的日期实时恢复
- [ ] 日历组件正确显示过滤后的日期

### 规划视图验证
- [ ] 混合型任务完成条件勾选后，规划视图中的后续日期不显示
- [ ] 撤销评分后，规划视图中的日期恢复正常显示
- [ ] 日期过滤逻辑正确工作

### 撤销功能验证
- [ ] 撤销评分后，originalEndTime 正确恢复
- [ ] 撤销评分后，积分正确重新计算
- [ ] 撤销评分后，规划视图中的日期正确恢复
- [ ] 如果有多个 conditionMet 记录，撤销一个不影响其他

### 边界情况验证
- [ ] 任务没有记录时的日期显示
- [ ] 任务有多个 conditionMet 记录时的处理
- [ ] 撤销所有 conditionMet 记录后的状态

## 技术要点

### 1. 响应式更新
- 使用 Vue 3 的 computed 属性确保数据变化时 UI 实时更新
- 使用 watch 监听 conditionMet 的变化

### 2. 数据一致性
- 确保 endTime 和 originalEndTime 的正确管理
- 确保记录删除后状态正确更新

### 3. 用户体验
- 日期变化应该平滑、实时
- 撤销操作应该可靠、可预测

## 风险和注意事项

### 1. 性能优化
- 避免不必要的重新计算
- 使用 computed 属性缓存计算结果

### 2. 数据完整性
- 确保 originalEndTime 只在第一次勾选完成条件时设置
- 确保撤销评分时正确判断是否需要恢复日期

### 3. 并发问题
- 处理用户快速勾选/取消勾选的情况
- 处理多个 conditionMet 记录的情况
