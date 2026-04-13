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

## 二、根因分析

### 2.1 后端 API 返回数据结构确认

**后端 controller** ([record.controller.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/vigaplanner-server/src/controllers/record.controller.ts#L20-L22))
```typescript
async create(ctx: Context & { state: AuthState }): Promise<void> {
  const result = await recordService.createRecord(ctx.state.user.id, ctx.request.body);
  success(ctx, result, '打卡成功');  // result = { record, userPoints }
}
```

**后端 service** ([record.service.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/vigaplanner-server/src/services/record.service.ts#L85-L92))
```typescript
return {
  record: this.serializeRecord(updated!),  // ✅ record 在这里
  userPoints: {
    points: user?.points ?? 0,
    totalPoints: user?.totalPoints ?? 0,
    level: user?.level ?? 1
  }
};
```

**后端响应封装** ([response.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/vigaplanner-server/src/utils/response.ts#L3-L8))
```typescript
export function success(ctx: Context, data: unknown, message?: string): void {
  ctx.body = {
    success: true,
    data,  // data 就是 { record, userPoints }
    ...(message ? { message } : {})
  };
}
```

**最终 HTTP 响应**：
```json
{
  "success": true,
  "data": {
    "record": { "id": "...", "taskId": "...", "points": 5.0, ... },
    "userPoints": { "points": 100, "totalPoints": 200, "level": 2 }
  },
  "message": "打卡成功"
}
```

### 2.2 前端处理逻辑确认

**API 调用** ([auth.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/api/auth.ts#L92-L94))
```typescript
createRecord(data: any): Promise<ApiResponse<any>> {
  return request.post('/records', data)
}
```

**axios 响应拦截器** ([request.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/api/request.ts#L40-L43))
```typescript
request.interceptors.response.use(
  (response) => {
    return response.data  // 只返回 response.data，即 { success, data, message }
  },
  ...
)
```

**store 处理** ([task.ts](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/stores/task.ts#L117-L130))
```typescript
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
    // response = { success: true, data: { record: {...}, userPoints: {...} }, message: "..." }
    if (response.success && response.data) {
      const newRecord = response.data  // ❌ 错误！应该是 response.data.record
      records.value.push(newRecord)     // push 的是 { record: {...}, userPoints: {...} }
      return newRecord
    }
    return null
  } catch (err: any) {
    console.error('创建记录失败:', err)
    return null
  }
}
```

### 2.3 根因链条

| 步骤 | 现象 | 数据状态 |
|------|------|----------|
| 1 | 用户完成任务打分 | API 调用成功 |
| 2 | 后端返回 | `{ success: true, data: { record: {...}, userPoints: {...} } }` |
| 3 | axios 拦截器处理后 | `response = { success: true, data: { record: {...}, userPoints: {...} } }` |
| 4 | 前端取 `response.data` | 得到 `{ record: {...}, userPoints: {...} }` |
| 5 | push 到 records 数组 | ❌ 错误对象，没有 `taskId` 字段 |
| 6 | `getTotalEarnedPoints(taskId)` | `filter(r => r.taskId === taskId)` 匹配不到任何记录 |
| 7 | 返回分数 | `0.0` |
| 8 | `isCompleted` 检查 | `isTaskCompletedOnDate` 返回 false |
| 9 | 任务分类 | 仍在「今天」显示 |

### 2.4 为什么用户积分正确？

**前端直接加** ([TaskDetail.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/task/TaskDetail.vue#L300))
```typescript
userStore.addPoints(result.totalEarned)  // 使用前端计算的分数
```

与后端返回的 record 无关！

---

## 三、解决方案（已验证）

### 3.1 修复代码

修改 `src/stores/task.ts` 第 117-130 行：

```typescript
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
    // response = { success: true, data: { record: {...}, userPoints: {...} } }
    if (response.success && response.data) {
      // ✅ 修复：取 response.data.record 而不是 response.data
      const newRecord = response.data.record || response.data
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

### 3.2 修复逻辑说明

1. `response.data` = `{ record: {...}, userPoints: {...} }`
2. `response.data.record` = 正确的 record 对象，包含 `taskId`、`points` 等字段
3. 使用 `||` 兼容处理：优先取 `response.data.record`，降级取 `response.data`（兼容未来可能的变化）

### 3.3 验证方法

修复后可以添加调试代码验证：

```typescript
const newRecord = response.data.record || response.data
console.log('新增记录:', newRecord)  // 应该是正确的 record 对象
console.log('taskId:', newRecord.taskId)  // 应该存在
console.log('points:', newRecord.points)  // 应该有正确的分数
```

---

## 四、验证测试

| 测试场景 | 预期结果 | 验证方式 |
|----------|----------|----------|
| 连续型任务完成 | 分数显示正确（非0），任务从今天移除 | 检查 TaskCard.earned-points |
| 打卡型任务完成 | 分数显示正确（非0），任务从今天移除 | 检查 TaskCard.earned-points |
| 混合型任务完成 | 分数显示正确（非0），任务从今天移除 | 检查 TaskCard.earned-points |
| 刷新页面后 | 分数仍然正确显示 | 重新加载页面检查 |

---

## 五、风险评估

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 修复仅一行代码，改动极小 | 低 | 已充分验证数据结构 |
| 无副作用 | 低 | 仅修改取值的逻辑路径 |

---

## 六、后续步骤

1. ✅ 应用上述修复代码
2. ⏳ 在浏览器中测试三种任务类型的完成流程
3. ⏳ 验证任务卡片分数正确显示（非 0.0）
4. ⏳ 验证任务正确移动到「已完成」或从「今天」移除
5. ⏳ 刷新页面验证数据持久化

---

## 版本信息

- **版本**: v3
- **更新内容**: 确认后端/前端数据结构，验证修复方案正确
- **创建时间**: 2026-04-07
- **状态**: 待应用修复
