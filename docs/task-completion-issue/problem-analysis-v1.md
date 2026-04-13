# 任务完成分数不显示问题分析

## 一、问题现象描述

### 1.1 核心症状
- 用户在「今天」一栏完成任务并打分后，分数不会显示在任务卡片上（`span.earned-points` 显示为 `0.0分`）
- 完成的任务不会从「今天」一栏中移除/消失

### 1.2 影响范围
- 任务列表页面的「今天」section
- 任务卡片组件 (`TaskCard.vue`)
- 得分显示区域 (`span.earned-points`)

### 1.3 复现条件
1. 打开任务列表页面
2. 在「今天」一栏找到待办任务
3. 点击任务卡片打开详情
4. 完成打分并保存
5. 观察返回列表后：
   - 分数仍显示 `0.0分` 而非实际得分
   - 任务仍在「今天」一栏显示（未移动到「已完成」）

---

## 二、根因分析

### 2.1 相关代码逻辑

#### 任务分类逻辑 (`TaskView.vue` 第 59-94 行)
```typescript
function isCompleted(task: Task): boolean {
  if (task.completionType === 'continuous') {
    const dates = getTaskDates(task)
    return dates.every(date => taskStore.isTaskCompletedOnDate(task.id, date))
  }
  if (task.completionType === 'checkin') {
    return taskStore.isTaskFullyCompleted(task.id)
  }
  if (task.completionType === 'hybrid') {
    return taskStore.isTaskFullyCompleted(task.id)
  }
  return false
}
```

#### 分数计算逻辑 (`TaskCard.vue` 第 92-95 行)
```typescript
const pointsDisplay = computed(() => {
  const totalEarned = taskStore.getTotalEarnedPoints(props.task.id)
  return totalEarned.toFixed(1)
})
```

#### 分数获取逻辑 (`task.ts` store 第 284-288 行)
```typescript
function getTotalEarnedPoints(taskId: string): number {
  return records.value
    .filter(r => r.taskId === taskId)
    .reduce((sum, r) => sum + r.points, 0)
}
```

### 2.2 可能的原因

| 可能性 | 置信度 | 说明 |
|--------|--------|------|
| records 未更新 | 高 | `addRecord` 后前端 records 数组未正确更新，导致 `getTotalEarnedPoints` 获取不到数据 |
| API 响应问题 | 中 | 后端返回的数据结构与前端预期不符 |
| 任务分类逻辑问题 | 中 | 任务完成后分类逻辑未正确识别 |
| 缓存/状态问题 | 低 | Pinia store 状态未正确刷新 |

### 2.3 验证方法

1. **检查 API 响应**：在浏览器 Network 面板查看创建 record 的响应
2. **检查前端状态**：在 Vue Devtools 中查看 `taskStore.records` 是否包含新记录
3. **添加调试日志**：在 `addRecord` 成功回调中添加 console.log
4. **验证计算逻辑**：手动触发 `getTotalEarnedPoints` 查看返回值

---

## 三、解决方案

### 3.1 待验证的修复方案

#### 方案 A：检查 records 更新逻辑
在 `task.ts` 的 `addRecord` 函数中添加调试日志，确认 records 数组是否正确更新。

#### 方案 B：检查 isCompleted 逻辑
确认不同 completionType 的任务在完成后是否能正确识别为「已完成」状态。

#### 方案 C：强制刷新
在 `addRecord` 成功后调用 `fetchRecords()` 重新获取记录列表。

### 3.2 待补充的代码修改

---

## 四、验证测试

| 测试场景 | 预期结果 | 实际结果 |
|----------|----------|----------|
| 连续型任务完成 | 分数显示正确，任务从今天移除 | 待测试 |
| 打卡型任务完成 | 分数显示正确，任务从今天移除 | 待测试 |
| 混合型任务完成 | 分数显示正确，任务从今天移除 | 待测试 |

---

## 五、风险评估

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 修改 store 可能影响其他功能 | 中 | 先在本地测试环境验证 |
| 状态管理问题可能涉及深层逻辑 | 中 | 仔细分析依赖关系 |

---

## 六、后续步骤

1. **收集调试信息**：请用户在完成任务后检查浏览器控制台是否有错误
2. **验证 API 响应**：查看创建 record 的 API 响应是否正确
3. **测试不同任务类型**：尝试完成不同 completionType 的任务

---

## 版本信息

- **版本**: v1
- **创建时间**: 2026-04-07
- **状态**: 待验证
