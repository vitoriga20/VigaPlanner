# 任务完成分数不显示问题 - 完整调试记录

## 一、问题描述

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

## 二、初步推测（错误假设）

### 2.1 第一阶段假设：API响应数据结构不匹配
**假设**：后端返回 `{ record: {...}, userPoints: {...} }`，但前端直接使用 `response.data`

**验证方法**：
- 添加调试日志查看 API 响应结构
- 检查 `response.data.taskId` 是否存在

**结果**：这个假设部分正确，但不是根本原因

### 2.2 第二阶段假设：Token刷新问题
**假设**：Token过期后刷新失败，导致请求被拒绝

**验证方法**：
- 检查 Network 面板中的 401 错误
- 添加 token 刷新流程的调试日志

**结果**：这个假设是错误的，token刷新正常工作

---

## 三、调试过程

### 3.1 第一轮：添加前端调试日志

在 `src/stores/task.ts` 的 `addRecord` 和 `getTotalEarnedPoints` 函数中添加调试日志：

```typescript
// addRecord 函数
console.log('[TaskStore] addRecord response:', response)
console.log('[TaskStore] newRecord:', newRecord)
console.log('[TaskStore] newRecord.taskId:', newRecord?.taskId)

// getTotalEarnedPoints 函数
console.log('[TaskStore] getTotalEarnedPoints - taskId:', taskId)
console.log('[TaskStore] getTotalEarnedPoints - records count:', records.value.length)
console.log(`[TaskStore] Record taskId=${r.taskId}, match=${r.taskId === taskId}`)
```

**观察到的现象**：
```
[TaskStore] getTotalEarnedPoints - records count: 0
[TaskStore] Record taskId=undefined, match=false
```

**结论**：records 数组为空，或者记录中没有 taskId 字段

### 3.2 第二轮：检查API响应结构

发现后端 `createRecord` 返回的数据结构：
```json
{
  "success": true,
  "data": {
    "record": { "id": "...", "taskId": "...", "points": 5.0, ... },
    "userPoints": { "points": 100, "totalPoints": 200, "level": 2 }
  }
}
```

**修复**：修改 `addRecord` 函数，使用 `response.data.record`：
```typescript
const newRecord = response.data.record
```

**结果**：问题仍然存在，仍然报 401 错误

### 3.3 第三轮：检查Token刷新流程

添加 token 刷新的调试日志：

```typescript
console.log('[Token Refresh] Response:', responseData)
console.log('[Token Refresh] New token:', token ? 'exists' : 'null')
console.log('[Token Refresh] Retrying original request...')
```

**观察到的现象**：
```
[Token Refresh] New token: exists
[Token Refresh] Updated localStorage and auth store
[Token Refresh] Retrying original request...
POST http://localhost:3000/api/v1/records 401 (Unauthorized)  ← 仍然失败！
```

**结论**：Token刷新成功，但重试请求仍然失败，问题不在前端

### 3.4 第四轮：添加后端调试日志（关键！）

在 `vigaplanner-server/src/middlewares/auth.ts` 添加调试日志：

```typescript
console.log('[Auth Middleware] Authorization header:', header ? 'exists' : 'missing');
console.log('[Auth Middleware] Token (first 20 chars):', token.substring(0, 20));
console.log('[Auth Middleware] Token verified successfully, user:', payload.username);
```

**观察到的现象**（关键发现！）：
```
[Auth Middleware] Token verified successfully, user: vitoriga  ✅ 认证成功！
[Auth Middleware] Token verification failed: Error: Record already exists for this date  ❌
```

**结论**：Token认证完全正常！真正的问题是业务逻辑错误（记录已存在），但被错误地包装成了401

### 3.5 第五轮：修复后端错误处理

**根本原因**：`auth.ts` 中间件的 `catch` 块捕获了所有异常，包括业务逻辑错误，并统一返回401

**修复**：只处理JWT验证错误，其他错误重新抛出：

```typescript
} catch (error) {
  // 只处理JWT验证相关的错误
  if (error instanceof jwt.TokenExpiredError || 
      error instanceof jwt.JsonWebTokenError || 
      error instanceof jwt.NotBeforeError) {
    ctx.status = 401;
    ctx.body = { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } };
    return;
  }
  
  // 其他错误（如业务逻辑错误）重新抛出
  throw error;
}
```

**结果**：后端现在正确返回 409 错误（记录已存在）

### 3.6 第六轮：修复前端数据获取

发现 `fetchRecords` 函数也有数据结构问题：

后端返回：
```json
{
  "success": true,
  "data": {
    "records": [...]
  }
}
```

前端错误处理：
```typescript
// 错误
records.value = Array.isArray(response.data) ? response.data : []
```

**修复**：
```typescript
// 正确
records.value = response.data.records || []
```

---

## 四、最终修复清单

### 4.1 后端修复

| 文件 | 问题 | 修复 |
|------|------|------|
| `middlewares/auth.ts` | catch块捕获所有异常并返回401 | 只处理JWT错误，其他错误重新抛出 |

### 4.2 前端修复

| 文件 | 问题 | 修复 |
|------|------|------|
| `stores/task.ts` - `addRecord` | 直接使用 `response.data` | 使用 `response.data.record` |
| `stores/task.ts` - `updateRecordPoints` | 直接使用 `response.data` | 使用 `response.data.record` |
| `stores/task.ts` - `fetchRecords` | 直接使用 `response.data` | 使用 `response.data.records` |
| `api/request.ts` | Token刷新后重试请求配置问题 | 创建新的请求配置对象 |

---

## 五、调试方法论总结

### 5.1 如何引导用户提供信息

#### 第一步：确认问题现象
**询问用户**：
1. 具体的问题表现是什么？（分数显示为0？任务不移动？）
2. 用户总积分是否正确显示？
3. 三种任务类型是否都有这个问题？

**目的**：缩小问题范围，确定是前端显示问题还是后端数据问题

#### 第二步：检查浏览器控制台
**引导用户**：
1. 打开浏览器开发者工具 (F12)
2. 切换到 Console 面板
3. 执行操作（完成任务打分）
4. 截图或复制控制台日志

**关键日志**：
```
[TaskStore] addRecord response: {...}
[TaskStore] getTotalEarnedPoints - records count: X
```

#### 第三步：检查Network面板
**引导用户**：
1. 切换到 Network 面板
2. 找到 `POST /api/v1/records` 请求
3. 查看 Response 内容

**关键信息**：
- 请求状态码（200? 401? 409?）
- 响应数据结构

#### 第四步：检查后端日志
**引导用户**：
1. 查看后端服务器的终端输出
2. 复制相关日志

**关键日志**：
```
[Auth Middleware] Token verified successfully, user: xxx
[Auth Middleware] Token verification failed: Error: xxx
```

### 5.2 调试技巧

#### 技巧1：分层调试
1. **前端显示层**：检查组件是否正确渲染数据
2. **前端数据层**：检查 store 中的数据是否正确
3. **网络层**：检查 API 请求和响应
4. **后端处理层**：检查后端日志

#### 技巧2：添加上下文标识
所有调试日志都应包含上下文标识：
```typescript
console.log('[TaskStore] xxx')  // ✅ 正确
console.log('xxx')              // ❌ 错误，难以追踪
```

#### 技巧3：验证假设
每次修复后都要验证：
1. 问题是否解决？
2. 是否引入新问题？
3. 是否影响其他功能？

---

## 六、经验教训

### 6.1 错误处理要精确
- 不要在中间件中捕获所有异常
- 只处理自己负责的错误类型
- 其他错误应该向上抛出

### 6.2 数据结构要一致
- 后端和前端要对数据结构有明确的约定
- 使用 TypeScript 接口定义数据结构
- 添加调试日志验证数据结构

### 6.3 调试要有系统性
- 从外到内，从简到繁
- 每次只改变一个变量
- 记录每次调试的结果

---

## 七、版本信息

- **版本**: v6 (最终版)
- **状态**: 已解决
- **解决时间**: 2026-04-08
- **修复文件**:
  - `vigaplanner-server/src/middlewares/auth.ts`
  - `src/stores/task.ts`
  - `src/api/request.ts`
