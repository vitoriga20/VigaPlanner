# 任务管理系统修复计划

## 问题分析

### 错误根源
`TypeError: Cannot create property 'value' on string '2026-04-02'` 发生在 TaskCalendar.vue 的 computed setter 中。当 `mode='single'` 时，`selectedDates.value = [dateStr]` 触发 setter，但 Vue 响应式系统无法正确处理。

---

## 修复任务清单

### 1. 修复日历组件 TypeError
**文件**: `src/components/task/TaskCalendar.vue`

**问题**: computed setter 直接赋值数组导致响应式错误

**修复方案**:
- 移除 computed setter，改用普通 ref + watch
- 直接在 `selectDate` 函数中 emit 更新事件
- 确保 single/multiple 模式都能正确工作

### 2. 新建任务自动填充当前时间
**文件**: `src/components/task/TaskCreateForm.vue`

**问题**: 默认时间固定为 '09:00'，不是当前系统时间

**修复方案**:
```typescript
onMounted(() => {
  const now = new Date()
  const today = formatDate(now, 'YYYY-MM-DD')
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  
  form.selectedDate = today
  form.startTime = currentTime  // 改为当前时间
  manualDateInput.value = today
  manualTimeInput.value = currentTime
})
```

### 3. 日历日期选择逻辑优化
**文件**: `src/components/task/TaskCalendar.vue`

**问题**: 单选/多选模式切换有 bug

**修复方案**:
- 单选模式：点击日期直接选中，替换之前的选择
- 多选模式：点击日期 toggle 选中状态
- 选中的日期有清晰的视觉反馈

### 4. 已完成任务从原分类移除
**文件**: `src/views/TaskView.vue`

**问题**: 任务评分后同时出现在原分类和"已完成"

**修复方案**:
```typescript
// 过滤掉今天已完成的任务
const todayTasks = computed(() => 
  taskStore.tasks.filter(t => 
    isToday(t.startTime) && 
    t.isActive && 
    !todayCompletedTaskIds.value.includes(t.id)
  )
)

const todayCompletedTaskIds = computed(() => {
  const todayRecords = taskStore.records.filter(r => isToday(r.completedAt))
  return todayRecords.map(r => r.taskId)
})
```

### 5. 任务卡片添加日期显示
**文件**: `src/components/task/TaskCard.vue`

**问题**: 只显示时间，没有日期

**修复方案**:
```vue
<template>
  <span class="task-time">
    <template v-if="isToday(task.startTime)">今天</template>
    <template v-else>{{ formatDate(task.startTime, 'M月D日') }}</template>
    {{ timeDisplay }}
  </span>
</template>
```

### 6. 允许重新评分
**文件**: `src/components/task/TaskDetail.vue`

**问题**: 已评分任务无法重新评分

**修复方案**:
- 添加"重新评分"按钮
- 点击后清除当前评分记录
- 重新显示评分界面

---

## 实施顺序

1. **TaskCalendar.vue** - 修复 TypeError（最高优先级）
2. **TaskCreateForm.vue** - 自动填充当前时间
3. **TaskView.vue** - 已完成任务从原分类移除
4. **TaskCard.vue** - 添加日期显示
5. **TaskDetail.vue** - 添加重新评分功能
6. **验证测试** - 运行类型检查和功能测试
