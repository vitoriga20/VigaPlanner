# 实现计划：积分和时间显示优化

## 需求分析

根据用户选中的三个元素，需要实现以下功能：

| 元素 | 当前状态 | 目标状态 |
|------|---------|---------|
| `.user-points` (AppHeader.vue) | 显示原始数值 `25.502666666666673 积分` | 保留两位小数 `25.50 积分` |
| `.time-text` (TaskView.vue) | 静态显示时间，不更新 | 实时更新显示当前时间 |
| `.task-points` (TaskWeeklyView.vue) | 显示任务总分数 | 显示当天实际所得分数 |

---

## 实现步骤

### 步骤 1：积分保留两位小数 (AppHeader.vue)

**文件**: `src/components/common/AppHeader.vue`

**修改内容**:
- 第 21 行：将 `{{ user.points }}` 改为 `{{ user.points.toFixed(2) }}`

```vue
<!-- 修改前 -->
<span class="user-points">{{ user.points }} 积分</span>

<!-- 修改后 -->
<span class="user-points">{{ user.points.toFixed(2) }} 积分</span>
```

---

### 步骤 2：实时时间显示 (TaskView.vue)

**文件**: `src/views/TaskView.vue`

**修改内容**:
1. 导入 `ref`, `onMounted`, `onUnmounted`
2. 将 `currentDateTime` 从 `computed` 改为 `ref`
3. 添加 `updateTime()` 函数更新时间
4. 在 `onMounted` 中启动定时器
5. 在 `onUnmounted` 中清除定时器

```typescript
// 修改前
import { ref, computed } from 'vue'

const currentDateTime = computed(() => {
  const now = new Date()
  return {
    date: formatDate(now, 'YYYY年MM月DD日'),
    time: formatDate(now, 'HH:mm'),
    weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()]
  }
})

// 修改后
import { ref, onMounted, onUnmounted } from 'vue'

const currentDateTime = ref({
  date: '',
  time: '',
  weekday: ''
})

let timeInterval: number | null = null

function updateTime() {
  const now = new Date()
  currentDateTime.value = {
    date: formatDate(now, 'YYYY年MM月DD日'),
    time: formatDate(now, 'HH:mm'),
    weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()]
  }
}

onMounted(() => {
  updateTime()
  timeInterval = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
```

---

### 步骤 3：显示当天实际所得分数 (TaskWeeklyView.vue)

**文件**: `src/components/task/TaskWeeklyView.vue`

**修改内容**:
1. 添加 `getTodayEarnedPoints` 函数计算当天实际所得分数
2. 修改模板显示当天所得分数

```typescript
// 添加函数
function getTodayEarnedPoints(task: Task, dateStr: string): number {
  const record = taskStore.getRecordByDate(task.id, dateStr)
  return record ? record.points : 0
}
```

```vue
<!-- 修改前 -->
<div class="task-points">
  {{ task.totalPoints }}分
</div>

<!-- 修改后 -->
<div class="task-points">
  {{ getTodayEarnedPoints(task, getDateString(date)).toFixed(1) }}分
</div>
```

---

## 文件修改清单

| 文件 | 修改类型 | 说明 |
|------|---------|------|
| `src/components/common/AppHeader.vue` | 修改 | 积分保留两位小数 |
| `src/views/TaskView.vue` | 修改 | 实时时间更新 |
| `src/components/task/TaskWeeklyView.vue` | 修改 | 显示当天实际所得分数 |

---

## 验证方式

1. **积分显示**: 检查 Header 中的积分是否显示为两位小数
2. **实时时间**: 观察时间是否每秒更新一次
3. **当天分数**: 在周视图中检查任务是否显示当天实际获得的分数（已完成任务显示得分，未完成显示 0分）
