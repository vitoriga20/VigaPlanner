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

### 2.1 关键发现：API 响应结构不匹配

**前端期望的数据结构**：
```typescript
// task.ts store addRecord 函数 (第 119-124 行)
const response = await recordApi.createRecord(record)
if (response.success && response.data) {
  const newRecord = response.data  // 期望 response.data 直接是 record 对象
  records.value.push(newRecord)
}
```

**后端实际返回的数据结构**：
```typescript
// record.service.ts createRecord 函数 (第 85-92 行)
return {
  record: this.serializeRecord(updated!),  // ✅ record 在这里
  userPoints: {
    points: user?.points ?? 0,
    totalPoints: user?.totalPoints ?? 0,
    level: user?.level ?? 1
  }
}
```

### 2.2 根因链条

| 步骤 | 现象 | 说明 |
|------|------|------|
| 1 | 用户完成任务打分 | API 调用成功 |
| 2 | 后端返回 `{ record: {...}, userPoints: {...} }` | 结构是嵌套的 |
| 3 | 前端取 `response.data` | 得到整个对象 `{ record, userPoints }` |
| 4 | 前端 push `response.data` 到 records | 错误地 push 了整个对象 |
| 5 | `getTotalEarnedPoints` 返回 0 | 因为 `r.taskId` 是 `undefined`（在错误对象结构中） |
| 6 | 任务分类到「今天」 | `isCompleted` 返回 false |

### 2.3 为什么用户积分显示正确？

```typescript
// TaskDetail.vue handleSave 函数 (第 300 行)
userStore.addPoints(result.totalEarned)  // ✅ 这里直接使用了前端计算的分数
```

**流程**：
1. 前端 `calculatePoints` 计算出 `result.totalEarned`
2. `userStore.addPoints(result.totalEarned)` 直接加到用户积分
3. **与后端返回的 record 无关**

所以用户积分显示正确 ✅，但任务记录是错误的数据结构 ❌

---

## 三、解决方案

### 3.1 修复代码

修改 `src/stores/task.ts` 第 117-130 行：

```typescript
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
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

1. 优先使用 `response.data.record`（后端实际返回的结构）
2. 降级使用 `response.data`（兼容直接返回 record 的情况）
3. 确保 push 的是正确的 record 对象，包含正确的 `taskId` 字段

---

## 四、验证测试

| 测试场景 | 预期结果 | 验证方式 |
|----------|----------|----------|
| 连续型任务完成 | 分数显示正确，任务从今天移除 | 检查 TaskCard.earned-points |
| 打卡型任务完成 | 分数显示正确，任务从今天移除 | 检查 TaskCard.earned-points |
| 混合型任务完成 | 分数显示正确，任务从今天移除 | 检查 TaskCard.earned-points |
| API 响应检查 | response.data.record 存在且包含 taskId | console.log |

---

## 五、风险评估

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 修复改动较小，仅一行 | 低 | 充分测试三种任务类型 |
| 可能影响其他调用 addRecord 的地方 | 低 | 检查是否有其他地方调用 |

---

## 六、后续步骤

1. 应用上述修复代码
2. 在浏览器中测试三种任务类型的完成流程
3. 验证任务卡片分数正确显示
4. 验证任务正确移动到「已完成」或从「今天」移除

---

## 版本信息

- **版本**: v2
- **更新内容**: 找到根因 - API 响应结构与前端期望不匹配
- **创建时间**: 2026-04-07
- **状态**: 待修复验证
