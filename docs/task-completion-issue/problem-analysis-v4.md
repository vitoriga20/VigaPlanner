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

## 二、全面根因分析

### 2.1 后端 API 返回数据结构

| 操作 | 后端返回结构 |
|------|-------------|
| createRecord | `{ record: {...}, userPoints: {...} }` |
| updateRecord | `{ record: {...}, userPoints: {...} }` |
| deleteRecord | `{ userPoints: {...} }` |
| getRecords | `[{ id, taskId, points, ... }]` (数组) |

### 2.2 前端 store 处理逻辑问题汇总

| 函数 | 问题 | 影响 |
|------|------|------|
| `addRecord` | 取 `response.data` 而非 `response.data.record` | push 错误对象，无 taskId |
| `updateRecordPoints` | 取 `response.data` 而非 `response.data.record` | 更新为错误对象，无 taskId |
| `deleteRecord` | ❌ 无问题，只用 `id` 删除 | - |
| `fetchRecords` | ❌ 无问题，直接用数组 | - |

### 2.3 根因链条详解

#### addRecord 流程分析

```
用户点击"保存评分"
    ↓
TaskDetail.handleSave() 调用:
  1. calculatePoints() 前端计算分数 → result.totalEarned
  2. taskStore.addRecord({ taskId, date, points, ... })
  3. userStore.addPoints(result.totalEarned)  ← 前端直接加 ✅
    ↓
后端处理:
  - 创建 Record
  - recomputeTaskPointsAndUpdateUser() 重新计算所有记录的积分
  - 返回 { record: {正确}, userPoints: {正确} }
    ↓
前端处理 (BUG!):
  const response = await recordApi.createRecord(record)
  const newRecord = response.data  // ❌ 得到 { record, userPoints }
  records.value.push(newRecord)    // ❌ push 的是错误对象
    ↓
问题:
  - records 数组里有错误对象 { record: {...}, userPoints: {...} }
  - 这个对象没有 taskId 字段
  - getTotalEarnedPoints(taskId) 过滤不到任何记录
  - 返回 0.0
    ↓
但是!
  - userStore.addPoints() 是用前端计算的 result.totalEarned
  - 与后端返回无关，所以用户积分显示正确 ✅
```

### 2.4 为什么三种任务都有问题？

因为 `addRecord` 函数只有一个，所有任务类型都调用它！

---

## 三、完整修复方案

### 3.1 需要修复的函数

#### 问题 1: addRecord (第 117-130 行)

```typescript
// 修改前
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
    if (response.success && response.data) {
      const newRecord = response.data  // ❌ 错误
      records.value.push(newRecord)
      return newRecord
    }
    return null
  } catch (err: any) {
    console.error('创建记录失败:', err)
    return null
  }
}

// 修改后
async function addRecord(record: Omit<CheckRecord, 'id' | 'createdAt'>): Promise<CheckRecord | null> {
  try {
    const response = await recordApi.createRecord(record)
    if (response.success && response.data) {
      const newRecord = response.data.record || response.data  // ✅ 修复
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

#### 问题 2: updateRecordPoints (第 146-161 行)

```typescript
// 修改前
async function updateRecordPoints(id: string, points: number): Promise<boolean> {
  try {
    const response = await recordApi.updateRecord(id, { points })
    if (response.success && response.data) {
      const index = records.value.findIndex(r => r.id === id)
      if (index !== -1) {
        records.value[index] = response.data  // ❌ 错误
      }
      return true
    }
    return false
  } catch (err: any) {
    console.error('更新记录失败:', err)
    return false
  }
}

// 修改后
async function updateRecordPoints(id: string, points: number): Promise<boolean> {
  try {
    const response = await recordApi.updateRecord(id, { points })
    if (response.success && response.data) {
      const index = records.value.findIndex(r => r.id === id)
      if (index !== -1) {
        records.value[index] = response.data.record || response.data  // ✅ 修复
      }
      return true
    }
    return false
  } catch (err: any) {
    console.error('更新记录失败:', err)
    return false
  }
}
```

### 3.2 修复后预期效果

| 场景 | 修复前 | 修复后 |
|------|--------|--------|
| 完成打卡 | 分数显示 0.0 | 分数正确显示 |
| 任务分类 | 仍留「今天」 | 正确移动到「已完成」 |
| 刷新页面 | 分数仍为 0 | 分数正确显示 |
| 修改评分 | 分数可能错乱 | 分数正确更新 |

---

## 四、验证测试清单

### 4.1 功能测试

| 测试项 | 测试步骤 | 预期结果 |
|--------|----------|----------|
| 连续型打卡 | 完成一个连续型任务 | 分数显示正确，任务从今天移除 |
| 打卡型打卡 | 完成一个打卡型任务 | 分数显示正确，任务从今天移除 |
| 混合型打卡 | 完成一个混合型任务 | 分数显示正确，任务从今天移除 |
| 刷新持久化 | 刷新页面 | 分数仍然正确显示 |
| 修改评分 | 撤销后重新打分 | 新分数正确显示 |

### 4.2 边界测试

| 测试项 | 测试步骤 | 预期结果 |
|--------|----------|----------|
| 多次打卡 | 同一天多次打卡 | 每个记录都正确 |
| 跨天查看 | 第二天查看昨天的记录 | 分数正确 |

---

## 五、风险评估

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| 修复两处，需要测试相关功能 | 中 | 按测试清单全面测试 |
| 可能有其他调用场景遗漏 | 低 | 检查是否有其他调用点 |

---

## 六、后续步骤

1. ✅ 应用 addRecord 修复
2. ✅ 应用 updateRecordPoints 修复
3. ⏳ 按测试清单验证
4. ⏳ 验证三种任务类型

---

## 版本信息

- **版本**: v4
- **更新内容**: 全面检查所有 records 相关操作，修复 addRecord 和 updateRecordPoints 两个函数
- **创建时间**: 2026-04-07
- **状态**: 待应用修复
