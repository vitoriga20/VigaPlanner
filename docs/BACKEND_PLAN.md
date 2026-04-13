# VigaPlanner 后端开发计划

## 一、项目概述

### 1.1 项目背景
VigaPlanner 前端已完成开发，当前使用 localStorage 进行数据持久化。后端开发目标是：
- 实现多设备数据同步
- 支持用户账号体系
- 提供数据备份与恢复
- 为未来扩展（社交、团队协作）预留空间

### 1.2 技术栈选型

| 类别 | 技术 | 版本 | 选型理由 |
|------|------|------|----------|
| **运行时** | Node.js | 20.x LTS | 与前端技术栈统一，生态丰富 |
| **框架** | Koa.js | 2.x | 轻量、中间件机制灵活 |
| **语言** | TypeScript | 5.x | 与前端类型定义一致，类型安全 |
| **数据库** | MongoDB | 7.x | 文档型数据库，与前端数据模型天然契合 |
| **ODM** | Mongoose | 8.x | MongoDB 官方 ODM，类型支持好 |
| **认证** | JWT | - | 无状态认证，适合 SPA |
| **密码加密** | bcrypt | 5.x | 行业标准密码哈希 |
| **参数校验** | Joi / Zod | - | 请求参数验证 |
| **日志** | Winston | 3.x | 企业级日志方案 |
| **测试** | Jest | 29.x | 单元测试与集成测试 |

### 1.3 整体架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                         VigaPlanner 全栈架构                         │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                      前端 (Vue 3 + Vite)                      │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │   │
│  │  │ TaskView │ │StatsView │ │ UserView │ │Settings  │        │   │
│  │  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘        │   │
│  │       │            │            │            │               │   │
│  │  ┌────┴────────────┴────────────┴────────────┴────┐         │   │
│  │  │              API Client (axios)                 │         │   │
│  │  └─────────────────────┬───────────────────────────┘         │   │
│  └────────────────────────┼──────────────────────────────────────┘   │
│                           │ HTTPS                                    │
│  ┌────────────────────────┼──────────────────────────────────────┐   │
│  │                        ▼                                       │   │
│  │  ┌─────────────────────────────────────────────────────────┐  │   │
│  │  │                    Koa.js 后端服务                       │  │   │
│  │  │  ┌──────────────────────────────────────────────────┐   │  │   │
│  │  │  │                   中间件层                        │   │  │   │
│  │  │  │  Logger │ CORS │ BodyParser │ Auth │ ErrorHandle │   │  │   │
│  │  │  └──────────────────────────────────────────────────┘   │  │   │
│  │  │                         │                               │  │   │
│  │  │  ┌──────────────────────┴──────────────────────────┐   │  │   │
│  │  │  │                    路由层                        │   │  │   │
│  │  │  │  /api/auth │ /api/users │ /api/tasks │ /api/... │   │  │   │
│  │  │  └──────────────────────┬──────────────────────────┘   │  │   │
│  │  │                         │                               │  │   │
│  │  │  ┌──────────────────────┴──────────────────────────┐   │  │   │
│  │  │  │                   Controller 层                  │   │  │   │
│  │  │  │  AuthController │ UserController │ TaskController │  │  │   │
│  │  │  └──────────────────────┬──────────────────────────┘   │  │   │
│  │  │                         │                               │  │   │
│  │  │  ┌──────────────────────┴──────────────────────────┐   │  │   │
│  │  │  │                    Service 层                    │   │  │   │
│  │  │  │  AuthService │ UserService │ TaskService │ ...   │  │  │   │
│  │  │  └──────────────────────┬──────────────────────────┘   │  │   │
│  │  │                         │                               │  │   │
│  │  │  ┌──────────────────────┴──────────────────────────┐   │  │   │
│  │  │  │                    Model 层 (Mongoose)           │  │  │   │
│  │  │  │  User │ Task │ CheckRecord │ Achievement │ Log   │  │  │   │
│  │  │  └──────────────────────┬──────────────────────────┘   │  │   │
│  │  └──────────────────────────┼──────────────────────────────┘  │   │
│  └─────────────────────────────┼─────────────────────────────────┘   │
│                                │                                      │
│  ┌─────────────────────────────┴─────────────────────────────────┐   │
│  │                       MongoDB 数据库                           │   │
│  │    Database: vigaplanner                                       │   │
│  │    Collections: users, tasks, records, achievements, logs     │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 二、数据库设计

### 2.1 用户表 (users)

```typescript
interface User {
  _id: ObjectId;              // MongoDB 主键
  username: string;           // 用户名（登录凭证）
  passwordHash: string;       // 密码哈希
  nickname: string;           // 昵称
  avatar: string;             // 头像URL
  points: number;             // 当前可用积分
  totalPoints: number;        // 累计总积分
  level: number;              // 当前等级
  settings: {                 // 用户设置
    theme: 'light' | 'dark' | 'auto';
    notifications: boolean;
    language: string;
    autoLogin: boolean;       // 自动登录开关
  };
  refreshToken?: string;      // 刷新令牌（用于自动登录）
  createdAt: Date;            // 注册时间
  updatedAt: Date;            // 更新时间
  lastLoginAt: Date;          // 最后登录时间
}

// Mongoose Schema
const UserSchema = new Schema({
  username: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  nickname: { type: String, required: true, maxlength: 50 },
  avatar: { type: String, default: '' },
  points: { type: Number, default: 0, min: 0 },
  totalPoints: { type: Number, default: 0, min: 0 },
  level: { type: Number, default: 1, min: 1, max: 10 },
  settings: {
    theme: { type: String, enum: ['light', 'dark', 'auto'], default: 'auto' },
    notifications: { type: Boolean, default: true },
    language: { type: String, default: 'zh-CN' },
    autoLogin: { type: Boolean, default: true }
  },
  refreshToken: { type: String },
  lastLoginAt: { type: Date }
}, { timestamps: true });

// 索引
UserSchema.index({ username: 1 });
UserSchema.index({ createdAt: -1 });
```

### 2.2 任务表 (tasks)

```typescript
interface Task {
  _id: ObjectId;
  userId: ObjectId;           // 所属用户
  title: string;              // 任务标题
  description: string;        // 任务描述
  categoryId: string;         // 分类ID
  timeType: 'point' | 'period' | 'fullday';
  startTime: Date;            // 开始时间
  endTime: Date;              // 结束时间
  originalEndTime?: Date;     // 原始结束时间（hybrid）
  repeatType: 'daily' | 'custom' | 'none';
  repeatDates: string[];      // 自定义重复日期
  totalPoints: number;        // 总积分
  evaluationDimensions: {     // 评价维度
    id: string;
    name: string;
    weight: number;
    description: string;
  }[];
  completionType: 'continuous' | 'checkin' | 'hybrid';
  completionCondition?: string;
  isActive: boolean;          // 是否激活
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose Schema
const TaskSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, maxlength: 100 },
  description: { type: String, default: '', maxlength: 500 },
  categoryId: { type: String, default: 'default' },
  timeType: { type: String, enum: ['point', 'period', 'fullday'], default: 'fullday' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  originalEndTime: { type: Date },
  repeatType: { type: String, enum: ['daily', 'custom', 'none'], default: 'none' },
  repeatDates: [{ type: String }],
  totalPoints: { type: Number, default: 0, min: 0 },
  evaluationDimensions: [{
    id: { type: String, required: true },
    name: { type: String, required: true },
    weight: { type: Number, default: 1 },
    description: { type: String }
  }],
  completionType: { type: String, enum: ['continuous', 'checkin', 'hybrid'], default: 'continuous' },
  completionCondition: { type: String },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// 索引
TaskSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ userId: 1, isActive: 1 });
TaskSchema.index({ userId: 1, startTime: 1, endTime: 1 });
```

### 2.3 打卡记录表 (records)

```typescript
interface CheckRecord {
  _id: ObjectId;
  userId: ObjectId;           // 所属用户
  taskId: ObjectId;           // 关联任务
  date: string;               // 打卡日期 YYYY-MM-DD
  points: number;             // 获得积分
  dimensions: {               // 各维度评分
    id: string;
    name: string;
    score: number;            // 0-100
    weight: number;
  }[];
  note?: string;              // 心得备注
  conditionMet?: boolean;     // 条件是否达成（hybrid）
  completedAt: Date;          // 完成时间
  createdAt: Date;
}

// Mongoose Schema
const RecordSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  date: { type: String, required: true },  // YYYY-MM-DD
  points: { type: Number, default: 0, min: 0 },
  dimensions: [{
    id: { type: String, required: true },
    name: { type: String, required: true },
    score: { type: Number, min: 0, max: 100 },
    weight: { type: Number, default: 1 }
  }],
  note: { type: String, maxlength: 1000 },
  conditionMet: { type: Boolean, default: false },
  completedAt: { type: Date, default: Date.now }
}, { timestamps: { createdAt: true, updatedAt: false } });

// 索引
RecordSchema.index({ userId: 1, taskId: 1, date: 1 }, { unique: true });
RecordSchema.index({ userId: 1, date: -1 });
RecordSchema.index({ taskId: 1 });
```

### 2.4 成就表 (achievements)

```typescript
interface Achievement {
  _id: ObjectId;
  userId: ObjectId;
  type: string;               // 成就类型
  name: string;               // 成就名称
  description: string;
  icon: string;
  earnedAt: Date;
}

// Mongoose Schema
const AchievementSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  icon: { type: String, default: '🏆' }
}, { timestamps: { createdAt: true, updatedAt: false } });

AchievementSchema.index({ userId: 1, type: 1 });
```

### 2.5 日志表 (logs)

```typescript
interface Log {
  _id: ObjectId;
  userId: ObjectId;
  action: string;             // 操作类型
  entityType: string;         // 实体类型
  entityId: ObjectId;         // 实体ID
  details: any;               // 详情
  createdAt: Date;
}

// Mongoose Schema
const LogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  entityType: { type: String, required: true },
  entityId: { type: Schema.Types.ObjectId },
  details: { type: Schema.Types.Mixed }
}, { timestamps: { createdAt: true, updatedAt: false } });

LogSchema.index({ userId: 1, createdAt: -1 });
```

---

## 三、API 接口设计

### 3.1 接口规范

**基础路径**: `/api/v1`

**认证方式**: Bearer Token (JWT)

**请求头**:
```
Authorization: Bearer <token>
Content-Type: application/json
```

**响应格式**:
```typescript
// 成功响应
{
  success: true,
  data: any,
  message?: string
}

// 错误响应
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: any
  }
}
```

### 3.2 认证模块 `/api/v1/auth`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| POST | `/login` | 用户登录 | ❌ |
| POST | `/logout` | 用户登出 | ✅ |
| POST | `/refresh` | 刷新 Token | ✅ |
| POST | `/auto-login` | 自动登录 | ❌ |
| PUT | `/password` | 修改密码 | ✅ |

**登录接口**:
```typescript
// POST /api/v1/auth/login
// Request
{
  username: string,       // 用户名
  password: string        // 密码
}
// Response
{
  success: true,
  data: {
    user: { id, username, nickname, avatar, points, level, ... },
    token: string,           // 访问令牌（短期有效）
    refreshToken: string,    // 刷新令牌（长期有效，用于自动登录）
    expiresIn: number        // token 有效期（秒）
  }
}
```

**自动登录接口**:
```typescript
// POST /api/v1/auth/auto-login
// Request
{
  refreshToken: string    // 本地存储的刷新令牌
}
// Response
{
  success: true,
  data: {
    user: { id, username, nickname, avatar, points, level, ... },
    token: string,           // 新的访问令牌
    refreshToken: string,    // 新的刷新令牌
    expiresIn: number
  }
}
// Error Response (refreshToken 无效或过期)
{
  success: false,
  error: {
    code: 'REFRESH_TOKEN_INVALID',
    message: '刷新令牌无效或已过期，请重新登录'
  }
}
```

**刷新 Token 接口**:
```typescript
// POST /api/v1/auth/refresh
// Request
{
  refreshToken: string
}
// Response
{
  success: true,
  data: {
    token: string,
    refreshToken: string,
    expiresIn: number
  }
}
```

**修改密码接口**:
```typescript
// PUT /api/v1/auth/password
// Headers: Authorization: Bearer <token>
// Request
{
  oldPassword: string,
  newPassword: string      // 8-32位，需包含字母和数字
}
// Response
{
  success: true,
  message: '密码修改成功，请重新登录'
}
```

### 3.3 用户模块 `/api/v1/users`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| GET | `/me` | 获取当前用户信息 | ✅ |
| PUT | `/me` | 更新用户信息 | ✅ |
| PUT | `/me/avatar` | 上传头像 | ✅ |
| PUT | `/me/settings` | 更新用户设置 | ✅ |
| GET | `/me/stats` | 获取用户统计 | ✅ |
| GET | `/me/achievements` | 获取成就列表 | ✅ |

**获取用户信息**:
```typescript
// GET /api/v1/users/me
// Response
{
  success: true,
  data: {
    id: string,
    username: string,
    nickname: string,
    avatar: string,
    points: number,
    totalPoints: number,
    level: number,
    settings: { theme, notifications, language, autoLogin },
    createdAt: string,
    lastLoginAt: string
  }
}
```

**更新用户设置（自动登录开关）**:
```typescript
// PUT /api/v1/users/me/settings
// Request
{
  theme?: 'light' | 'dark' | 'auto',
  notifications?: boolean,
  language?: string,
  autoLogin?: boolean      // 开启/关闭自动登录
}
// Response
{
  success: true,
  data: {
    settings: { theme, notifications, language, autoLogin }
  }
}
```

**获取用户统计**:
```typescript
// GET /api/v1/users/me/stats
// Response
{
  success: true,
  data: {
    totalTasks: number,
    completedTasks: number,
    totalRecords: number,
    streak: number,              // 连续打卡天数
    totalPointsEarned: number,
    levelProgress: number        // 当前等级进度 0-100
  }
}
```

### 3.4 任务模块 `/api/v1/tasks`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| GET | `/` | 获取任务列表 | ✅ |
| GET | `/:id` | 获取单个任务 | ✅ |
| POST | `/` | 创建任务 | ✅ |
| PUT | `/:id` | 更新任务 | ✅ |
| DELETE | `/:id` | 删除任务 | ✅ |
| GET | `/:id/dates` | 获取任务日期列表 | ✅ |

**获取任务列表**:
```typescript
// GET /api/v1/tasks?status=active&startDate=2026-04-01&endDate=2026-04-30
// Query Parameters
{
  status?: 'active' | 'completed' | 'all',
  startDate?: string,
  endDate?: string,
  category?: string,
  page?: number,
  limit?: number
}
// Response
{
  success: true,
  data: {
    tasks: Task[],
    pagination: {
      total: number,
      page: number,
      limit: number,
      totalPages: number
    }
  }
}
```

**创建任务**:
```typescript
// POST /api/v1/tasks
// Request
{
  title: string,
  description?: string,
  categoryId?: string,
  timeType: 'point' | 'period' | 'fullday',
  startTime: string,          // ISO 8601
  endTime: string,
  repeatType: 'daily' | 'custom' | 'none',
  repeatDates?: string[],
  totalPoints: number,
  evaluationDimensions: { id, name, weight, description }[],
  completionType: 'continuous' | 'checkin' | 'hybrid',
  completionCondition?: string
}
// Response
{
  success: true,
  data: Task,
  message: '任务创建成功'
}
```

### 3.5 打卡记录模块 `/api/v1/records`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| GET | `/` | 获取记录列表 | ✅ |
| GET | `/:id` | 获取单条记录 | ✅ |
| POST | `/` | 创建打卡记录 | ✅ |
| PUT | `/:id` | 更新记录 | ✅ |
| DELETE | `/:id` | 删除记录 | ✅ |
| GET | `/task/:taskId` | 获取任务的所有记录 | ✅ |
| GET | `/date/:date` | 获取某天的所有记录 | ✅ |

**创建打卡记录**:
```typescript
// POST /api/v1/records
// Request
{
  taskId: string,
  date: string,               // YYYY-MM-DD
  points: number,
  dimensions: { id, name, score, weight }[],
  note?: string,
  conditionMet?: boolean
}
// Response
{
  success: true,
  data: {
    record: CheckRecord,
    userPoints: {             // 更新后的用户积分
      points: number,
      totalPoints: number,
      level: number
    }
  },
  message: '打卡成功'
}
```

### 3.6 成就模块 `/api/v1/achievements`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| GET | `/` | 获取成就列表 | ✅ |
| GET | `/types` | 获取成就类型列表 | ✅ |

### 3.7 数据同步模块 `/api/v1/sync`

| Method | Path | 描述 | 认证 |
|--------|------|------|------|
| POST | `/upload` | 上传本地数据 | ✅ |
| GET | `/download` | 下载云端数据 | ✅ |
| POST | `/merge` | 合并数据 | ✅ |

**上传本地数据**:
```typescript
// POST /api/v1/sync/upload
// Request
{
  tasks: Task[],
  records: CheckRecord[],
  achievements: Achievement[],
  user: User,
  clientTimestamp: string
}
// Response
{
  success: true,
  data: {
    uploaded: {
      tasks: number,
      records: number,
      achievements: number
    },
    conflicts: Conflict[]     // 冲突记录
  }
}
```

---

## 四、项目目录结构

```
vigaplanner-server/
├── src/
│   ├── config/                    # 配置文件
│   │   ├── index.ts               # 主配置
│   │   ├── database.ts            # 数据库配置
│   │   ├── jwt.ts                 # JWT 配置
│   │   └── admin.ts               # 管理员账号配置
│   ├── models/                    # Mongoose 模型
│   │   ├── index.ts
│   │   ├── User.ts
│   │   ├── Task.ts
│   │   ├── Record.ts
│   │   ├── Achievement.ts
│   │   └── Log.ts
│   ├── controllers/               # 控制器
│   │   ├── auth.controller.ts
│   │   ├── user.controller.ts
│   │   ├── task.controller.ts
│   │   ├── record.controller.ts
│   │   ├── achievement.controller.ts
│   │   └── sync.controller.ts
│   ├── services/                  # 业务逻辑层
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── task.service.ts
│   │   ├── record.service.ts
│   │   ├── achievement.service.ts
│   │   ├── points.service.ts      # 积分计算
│   │   └── sync.service.ts
│   ├── middlewares/               # 中间件
│   │   ├── auth.ts                # JWT 认证
│   │   ├── validator.ts           # 参数校验
│   │   ├── errorHandler.ts        # 错误处理
│   │   ├── logger.ts              # 日志
│   │   └── rateLimiter.ts         # 限流
│   ├── routes/                    # 路由
│   │   ├── index.ts
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── task.routes.ts
│   │   ├── record.routes.ts
│   │   ├── achievement.routes.ts
│   │   └── sync.routes.ts
│   ├── validators/                # 参数校验规则
│   │   ├── auth.validator.ts
│   │   ├── user.validator.ts
│   │   ├── task.validator.ts
│   │   └── record.validator.ts
│   ├── utils/                     # 工具函数
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   ├── response.ts
│   │   └── date.ts
│   ├── types/                     # TypeScript 类型
│   │   ├── index.ts
│   │   ├── user.ts
│   │   ├── task.ts
│   │   └── record.ts
│   └── app.ts                     # 应用入口
├── scripts/                       # 脚本
│   └── init-admin.ts              # 初始化管理员账号
├── tests/                         # 测试文件
│   ├── unit/
│   └── integration/
├── .env.example                   # 环境变量示例
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## 五、开发阶段规划

### 阶段一：基础架构搭建 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| 项目初始化 | P0 | 创建项目、配置 TypeScript、ESLint |
| 数据库连接 | P0 | MongoDB 连接、Mongoose 配置 |
| 基础中间件 | P0 | Logger、Error Handler、CORS |
| 用户模型 | P0 | User Schema 定义 |
| 初始化管理员 | P0 | 创建默认管理员账号 |

### 阶段二：用户认证模块 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| 登录接口 | P0 | 用户名+密码登录，JWT Token 生成 |
| 自动登录接口 | P0 | Refresh Token 验证，自动续期 |
| 认证中间件 | P0 | Token 验证 |
| 密码加密 | P0 | bcrypt 实现 |
| 修改密码 | P1 | 旧密码验证 + 新密码设置 |

### 阶段三：任务模块 (预计 3 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| Task 模型 | P0 | Schema 定义、索引 |
| CRUD 接口 | P0 | 创建、查询、更新、删除 |
| 日期计算逻辑 | P1 | getTaskDates 服务端实现 |
| 任务分类 | P2 | 分类管理 |

### 阶段四：打卡记录模块 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| Record 模型 | P0 | Schema 定义 |
| CRUD 接口 | P0 | 创建、查询、更新、删除 |
| 积分计算 | P0 | 服务端积分计算逻辑 |
| 等级更新 | P1 | 自动更新用户等级 |

### 阶段五：成就与统计模块 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| Achievement 模型 | P1 | Schema 定义 |
| 成就触发逻辑 | P1 | 自动检测成就达成 |
| 统计接口 | P1 | 用户统计数据聚合 |
| 连续打卡计算 | P1 | streak 计算 |

### 阶段六：数据同步模块 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| 数据上传接口 | P1 | 批量导入本地数据 |
| 数据下载接口 | P1 | 导出云端数据 |
| 冲突处理 | P2 | 数据合并策略 |

### 阶段七：测试与优化 (预计 2 天)

| 任务 | 优先级 | 说明 |
|------|--------|------|
| 单元测试 | P1 | 核心业务逻辑测试 |
| 集成测试 | P1 | API 接口测试 |
| 性能优化 | P2 | 查询优化、缓存 |
| 文档完善 | P2 | API 文档 |

---

## 六、环境变量配置

```bash
# .env.example

# 服务配置
NODE_ENV=development
PORT=3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/vigaplanner

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d                # 访问令牌有效期
JWT_REFRESH_EXPIRES_IN=30d       # 刷新令牌有效期（用于自动登录）

# 管理员账号（首次启动时自动创建）
ADMIN_USERNAME=vitoriga
ADMIN_PASSWORD=1Sheenzhi~~

# 日志
LOG_LEVEL=debug

# 限流
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 七、自动登录机制说明

### 7.1 工作流程

```
┌─────────────────────────────────────────────────────────────────┐
│                       自动登录流程                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. 首次登录                                                     │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐                     │
│  │ 用户登录 │───→│ 返回    │───→│ 本地存储 │                     │
│  │         │    │ token + │    │ token   │                     │
│  │         │    │ refresh │    │ refresh │                     │
│  └─────────┘    └─────────┘    └─────────┘                     │
│                                                                 │
│  2. 自动登录（用户打开应用时）                                    │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐                     │
│  │ 检查本地 │───→│ 有      │───→│ 调用    │                     │
│  │ refresh │    │ refresh │    │/auto-login│                    │
│  │         │    │         │    │         │                     │
│  └─────────┘    └─────────┘    └─────────┘                     │
│                      │                                          │
│                      │ 无 refresh                               │
│                      ▼                                          │
│                 ┌─────────┐                                     │
│                 │ 跳转登录 │                                     │
│                 │ 页面    │                                     │
│                 └─────────┘                                     │
│                                                                 │
│  3. Token 过期时                                                 │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐                     │
│  │ API请求 │───→│ 401错误 │───→│ 用refresh│                     │
│  │         │    │         │    │ 刷新token│                     │
│  └─────────┘    └─────────┘    └─────────┘                     │
│                                      │                          │
│                                      ▼                          │
│                                 ┌─────────┐                     │
│                                 │ 重试请求 │                     │
│                                 └─────────┘                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 7.2 前端实现要点

```typescript
// 本地存储
localStorage.setItem('token', data.token)
localStorage.setItem('refreshToken', data.refreshToken)

// 自动登录检查
const refreshToken = localStorage.getItem('refreshToken')
if (refreshToken) {
  const res = await api.post('/auth/auto-login', { refreshToken })
  localStorage.setItem('token', res.data.token)
  localStorage.setItem('refreshToken', res.data.refreshToken)
}

// 用户可关闭自动登录
// PUT /api/v1/users/me/settings { autoLogin: false }
// 关闭后服务端会清除 refreshToken
```

---

## 八、风险与应对

| 风险 | 影响 | 应对策略 |
|------|------|----------|
| 数据迁移复杂 | 高 | 提供数据导入工具，支持增量同步 |
| 并发写入冲突 | 中 | 使用 MongoDB 事务，乐观锁 |
| 积分计算不一致 | 中 | 前后端使用相同计算逻辑，定期校准 |
| Token 安全 | 高 | HTTPS、短期 Token、Refresh Token 机制 |
| 自动登录被滥用 | 中 | Refresh Token 绑定设备指纹，异常检测 |

---

**文档版本**: v1.1
**创建时间**: 2026-04-06
**最后更新**: 2026-04-06
**预计开发周期**: 15 天

## 更新日志

### v1.1 (2026-04-06)
- 移除邮箱登录，改为用户名登录
- 添加自动登录功能（Refresh Token 机制）
- 添加默认管理员账号配置
- 移除注册、忘记密码、重置密码接口
- 新增自动登录接口 `/auth/auto-login`
- 用户设置新增 `autoLogin` 开关
