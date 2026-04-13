# 任务完成分数不显示问题分析

## 一、问题现象描述

### 1.1 核心症状
- 用户在「今天」一栏完成任务并打分后，分数不会显示在任务卡片上（`span.earned-points` 显示为 `0.0分`）
- 完成的任务不会从「今天」一栏中移除/消失
- **关键线索**：用户总积分（`span.user-points`）✅ 正确增加，但任务卡片积分 ❌ 不显示

### 1.2 影响范围
- 任务列表页面的「今天」section
- 任务卡片组件 (`TaskCard.vue`)
- 得分显示区域 (`span.earned-points`)

### 1.3 复现条件
所有三种任务类型都有此问题：
- 连续型 (`continuous`)
- 打卡型 (`checkin`)
- 混合型 (`hybrid`)

---

## 二、调试检验方法

### 2.1 方法一：浏览器 Network 面板检查 API 响应

**步骤**：
1. 打开浏览器开发者工具 (F12)
2. 切换到 Network 面板
3. 完成一个任务打分
4. 找到 `POST /api/v1/records` 请求
5. 查看 Response

**预期响应结构**：
```json
{
  "success": true,
  "data": {
    "record": {
      "id": "xxx",
      "taskId": "xxx",
      "date": "2026-04-07",
      "points": 5.0,
      "dimensions": [...],
      "note": "",
      "conditionMet": false,
      "completedAt": "...",
      "createdAt": "..."
    },
    "userPoints": {
      "points": 100,
      "totalPoints": 200,
      "level": 2
    }
  },
  "message": "打卡成功"
}
```

**检验点**：
- [ ] `response.data.record` 是否存在？
- [ ] `response.data.record.taskId` 是否存在？
- [ ] `response.data.record.points` 是否是正确的数值？

---

### 2.2 方法二：前端代码添加调试日志

**在 `src/stores/task.ts` 的 `addRecord` 函数中添加**：

```typescript
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
    
    // ===== 调试日志 START =====
    console.log('=== addRecord 调试 ===')
    console.log('完整响应:', response)
    console.log('response.success:', response.success)
    console.log('response.data:', response.data)
    console.log('response.data 类型:', typeof response.data)
    console.log('response.data.record:', response.data?.record)
    console.log('response.data.taskId:', response.data?.taskId)  // 关键！
    // ===== 调试日志 END =====
    
    if (response.success && response.data) {
      const newRecord = response.data
      records.value.push(newRecord)
      return newRecord
    }
    return null
  } catch (err: any) {
    console.error('创建记录失败:', err)
    return null
  }
}
```

**检验点**：
- [ ] `response.data` 是什么类型？`object`
- [ ] `response.data.taskId` 是 `undefined` 吗？
- [ ] `response.data.record` 存在吗？

---

### 2.3 方法三：检查 records 数组状态

**在 `addRecord` 函数 push 后添加**：

```typescript
if (response.success && response.data) {
  const newRecord = response.data
  records.value.push(newRecord)
  
  // ===== 调试日志 =====
  console.log('=== push 后 records 状态 ===')
  console.log('records 数量:', records.value.length)
  console.log('最后一条记录:', records.value[records.value.length - 1])
  console.log('最后一条记录的 taskId:', records.value[records.value.length - 1]?.taskId)
  // ===== 调试日志 END =====
  
  return newRecord
}
```

**检验点**：
- [ ] 最后一条记录有 `taskId` 字段吗？
- [ ] 如果 `taskId` 是 `undefined`，说明 push 了错误的对象

---

### 2.4 方法四：检查 getTotalEarnedPoints 计算

**在 `src/stores/task.ts` 的 `getTotalEarnedPoints` 函数中添加**：

```typescript
function getTotalEarnedPoints(taskId: string): number {
  console.log('=== getTotalEarnedPoints 调试 ===')
  console.log('查询 taskId:', taskId)
  console.log('records 数量:', records.value.length)
  
  const filtered = records.value.filter(r => {
    console.log(`记录 r.taskId=${r.taskId}, 匹配=${r.taskId === taskId}`)
    return r.taskId === taskId
  })
  
  console.log('匹配到的记录数:', filtered.length)
  console.log('匹配到的记录:', filtered)
  
  const total = filtered.reduce((sum, r) => sum + r.points, 0)
  console.log('计算总分:', total)
  
  return total
}
```

**检验点**：
- [ ] `filtered.length` 是 0 吗？
- [ ] 如果是 0，说明 `r.taskId` 与 `taskId` 不匹配
- [ ] 检查 `r.taskId` 的实际值是什么

---

### 2.5 方法五：Vue Devtools 检查状态

**步骤**：
1. 安装 Vue Devtools 浏览器扩展
2. 完成一个任务打分
3. 打开 Vue Devtools
4. 选择 Pinia → task store
5. 查看 `records` 数组

**检验点**：
- [ ] `records` 数组最后一条记录的结构
- [ ] 是否有 `taskId` 字段？
- [ ] 是否有 `record` 和 `userPoints` 两个嵌套对象？

---

### 2.6 方法六：检查前端计算与后端返回的差异

**在 `TaskDetail.vue` 的 `handleSave` 函数中添加**：

```typescript
function handleSave() {
  const totalDays = taskDates.value.length
  const completedDays = completedDates.value.length + (currentRecord.value ? 0 : 1)
  
  const result = calculatePoints(props.task.totalPoints, props.task.evaluationDimensions, scores.value, {
    completionType: props.task.completionType,
    totalDays,
    completedDays,
    isConditionMet: props.task.completionType === 'hybrid' ? conditionMet.value : undefined
  })
  
  // ===== 调试日志 =====
  console.log('=== handleSave 调试 ===')
  console.log('前端计算的分数:', result.totalEarned)
  console.log('即将调用 addRecord...')
  // ===== 调试日志 END =====
  
  taskStore.addRecord({
    taskId: props.task.id,
    date: selectedDate.value,
    points: result.totalEarned,
    dimensions: scores.value,
    note: note.value,
    conditionMet: props.task.completionType === 'hybrid' ? conditionMet.value : undefined,
    completedAt: new Date().toISOString()
  })
  
  userStore.addPoints(result.totalEarned)  // ← 这里直接用前端计算的分数
  emit('close')
}
```

**检验点**：
- [ ] 前端计算的分数是否正确？
- [ ] `userStore.addPoints` 使用的是前端计算值，与后端无关

---

## 三、预期调试结果

### 3.1 如果问题确实是数据结构不匹配

**预期输出**：
```
=== addRecord 调试 ===
完整响应: { success: true, data: { record: {...}, userPoints: {...} }, message: "打卡成功" }
response.data: { record: {...}, userPoints: {...} }
response.data 类型: object
response.data.record: { id: "xxx", taskId: "xxx", points: 5.0, ... }
response.data.taskId: undefined  ← 关键！data 本身没有 taskId
```

```
=== push 后 records 状态 ===
最后一条记录: { record: {...}, userPoints: {...} }  ← 错误结构
最后一条记录的 taskId: undefined  ← 关键！
```

```
=== getTotalEarnedPoints 调试 ===
查询 taskId: task-xxx
记录 r.taskId=undefined, 匹配=false  ← 匹配失败
匹配到的记录数: 0
计算总分: 0
```

### 3.2 如果问题不是数据结构

需要根据实际调试输出重新分析。

---

## 四、调试清单

| 步骤 | 检查项 | 预期结果 | 实际结果 |
|------|--------|----------|----------|
| 1 | Network 响应中 `data.record` 存在 | ✅ | |
| 2 | `response.data.taskId` | `undefined` | |
| 3 | `response.data.record.taskId` | 存在 | |
| 4 | push 后最后记录的 `taskId` | `undefined` (问题) | |
| 5 | `getTotalEarnedPoints` 匹配数 | 0 (问题) | |

---

## 五、结论

通过以上调试方法，可以确认：

1. **后端返回**：`{ success, data: { record, userPoints } }`
2. **前端取值**：`response.data` = `{ record, userPoints }`
3. **push 到数组**：错误对象，无 `taskId`
4. **计算分数**：匹配不到，返回 0

---

## 版本信息

- **版本**: v5
- **更新内容**: 提供详细调试检验方法，不修改代码
- **创建时间**: 2026-04-07
- **状态**: 待调试验证
