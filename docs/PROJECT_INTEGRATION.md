# VigaPlanner 项目对接文档

## 一、项目概述

### 1.1 项目名称
**VigaPlanner** - 樱花主题任务规划与打卡系统

### 1.2 项目简介
VigaPlanner 是一款基于 Vue 3 的个人任务管理与打卡应用，采用樱花/二次元风格 UI 设计，支持任务创建、多维度评分、积分等级系统、数据统计等功能。

### 1.3 核心特性
- 🌸 樱花主题玻璃拟态 UI 设计
- ✅ 三种任务完成模式（持续型/打卡型/混合型）
- 📊 多维度评分系统
- 🏆 积分与等级成长体系
- 📅 周视图与列表视图双模式
- 📈 数据统计与可视化图表
- 💾 本地存储持久化

### 1.4 目标用户
个人用户，用于日常习惯养成、任务管理、自我提升追踪

---

## 二、技术架构

### 2.1 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| **前端框架** | Vue 3 (Composition API) | ^3.5.30 |
| **构建工具** | Vite | ^8.0.1 |
| **路由** | Vue Router | ^4.6.4 |
| **状态管理** | Pinia | ^3.0.4 |
| **UI 组件库** | Element Plus | ^2.13.6 |
| **图表库** | ECharts | ^6.0.0 |
| **日期处理** | Day.js | ^1.11.20 |
| **工具库** | Lodash-es | ^4.17.23 |
| **样式预处理** | Sass | ^1.98.0 |
| **语言** | TypeScript | ~5.9.3 |

### 2.2 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        VigaPlanner                          │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │
│  │ Views   │  │Components│  │  Stores  │  │    Utils     │ │
│  ├─────────┤  ├──────────┤  ├──────────┤  ├──────────────┤ │
│  │TaskView │  │ TaskCard │  │ taskStore│  │ date.ts      │ │
│  │StatsView│  │ TaskDetail│  │ userStore│  │ points.ts    │ │
│  │UserView │  │ TaskWeekly│  │ statsStore│  │ storage.ts   │ │
│  │LogView  │  │ TaskCreate│  │ logStore │  │ uuid.ts      │ │
│  │Settings │  │ TaskEdit  │  │settings  │  │ import/export│ │
│  │Welcome  │  │ Anime*    │  │          │  │              │ │
│  └─────────┘  └──────────┘  └──────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────┐ │
│  │                    Types (TypeScript)                   │ │
│  │  task.ts | user.ts | achievement.ts | stats.ts | log.ts │ │
│  └────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────┐ │
│  │                  localStorage (持久化)                   │ │
│  │     tasks | records | user | achievements | settings    │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 2.3 路由结构

| 路径 | 名称 | 组件 | 说明 |
|------|------|------|------|
| `/welcome` | Welcome | WelcomeView.vue | 欢迎页（需无用户） |
| `/` | Layout | LayoutView.vue | 主布局容器 |
| `/tasks` | Tasks | TaskView.vue | 任务打卡主页 |
| `/logs` | Logs | LogView.vue | 日志记录页 |
| `/stats` | Stats | StatsView.vue | 数据统计页 |
| `/user` | User | UserView.vue | 用户中心页 |
| `/settings` | Settings | SettingsView.vue | 设置页 |

---

## 三、数据模型设计

### 3.1 任务模型 (Task)

```typescript
interface Task {
  id: string                    // 任务唯一ID (UUID)
  title: string                 // 任务标题
  description: string           // 任务描述
  category: string              // 分类ID
  timeType: 'point' | 'period' | 'fullday'  // 时间类型
  startTime: string             // 开始时间 ISO
  endTime: string               // 结束时间 ISO
  originalEndTime?: string      // 原始结束时间（hybrid类型用）
  repeatType: 'daily' | 'custom' | 'none'  // 重复类型
  repeatDates: string[]         // 自定义重复日期数组
  totalPoints: number           // 总积分
  evaluationDimensions: EvaluationDimension[]  // 评价维度
  completionType: 'continuous' | 'checkin' | 'hybrid'  // 完成方式
  completionCondition?: string  // 完成条件描述（hybrid用）
  isActive: boolean             // 是否激活
  createdAt: string             // 创建时间
  updatedAt: string             // 更新时间
}
```

### 3.2 评价维度 (EvaluationDimension)

```typescript
interface EvaluationDimension {
  id: string        // 维度ID
  name: string      // 维度名称
  weight: number    // 权重 (0-1)
  description: string  // 描述说明
}
```

### 3.3 打卡记录 (CheckRecord)

```typescript
interface CheckRecord {
  id: string                              // 记录ID
  taskId: string                          // 关联任务ID
  date: string                            // 打卡日期 YYYY-MM-DD
  points: number                          // 获得积分
  dimensions: { id, name, score, weight }[]  // 各维度评分
  note?: string                           // 心得备注
  conditionMet?: boolean                  // 条件是否达成（hybrid）
  completedAt: string                     // 完成时间
  createdAt: string                       // 创建时间
}
```

### 3.4 用户模型 (User)

```typescript
interface User {
  id: string            // 用户ID
  nickname: string      // 昵称
  avatar: string        // 头像
  points: number        // 当前可用积分
  level: number         // 当前等级
  totalPoints: number   // 累计总积分
  createdAt: string     // 注册时间
  updatedAt: string     // 更新时间
}
```

### 3.5 成就模型 (Achievement)

```typescript
interface Achievement {
  id: string          // 成就ID
  type: string        // 成就类型
  name: string        // 成就名称
  description: string // 成就描述
  icon: string        // 成就图标
  earnedAt: string    // 获得时间
}
```

### 3.6 统计模型

```typescript
interface DailyStats {
  date: string           // 日期
  completedTasks: number // 完成任务数
  totalTasks: number     // 总任务数
  pointsEarned: number   // 获得积分
}

interface StatsSummary {
  totalTasks: number       // 总任务数
  completedToday: number   // 今日完成数
  streak: number           // 连续打卡天数
  totalLogs: number        // 总日志数
}
```

---

## 四、任务完成模式详解

### 4.1 三种完成模式

| 模式 | 类型值 | 说明 | 适用场景 |
|------|--------|------|----------|
| **持续型** | `continuous` | 每天独立打分，按天计算积分 | 每日习惯打卡 |
| **打卡型** | `checkin` | 打卡一次即完成，获得全部积分 | 一次性任务 |
| **混合型** | `hybrid` | 可设置完成条件，达成后提前结束 | 有目标的周期性任务 |

### 4.2 积分计算规则

```
基础积分 = totalPoints / 总天数（持续型）或 已完成天数（混合型-已达成）

实际获得 = Σ(基础积分 × 维度权重 × 维度得分/100)
```

### 4.3 等级系统

| 等级 | 称号 | 所需积分 |
|------|------|----------|
| Lv.1 | 新手上路 | 0 |
| Lv.2 | 初窥门径 | 100 |
| Lv.3 | 渐入佳境 | 300 |
| Lv.4 | 驾轻就熟 | 600 |
| Lv.5 | 炉火纯青 | 1000 |
| Lv.6 | 登峰造极 | 1500 |
| Lv.7 | 出神入化 | 2500 |
| Lv.8 | 返璞归真 | 4000 |
| Lv.9 | 天人合一 | 6000 |
| Lv.10 | 超凡入圣 | 10000+ |

---

## 五、核心功能模块

### 5.1 任务模块 (TaskView)

**主要功能：**
- 任务列表展示（按过去/今天/明后天/未来/已完成分组）
- 周视图规划模式
- 任务创建、编辑、删除
- 任务打卡评分
- 右键菜单快捷操作

**关键组件：**
- `TaskCard.vue` - 任务卡片
- `TaskDetail.vue` - 任务详情/评分弹窗
- `TaskCreateForm.vue` - 创建表单
- `TaskEditModal.vue` - 编辑弹窗
- `TaskWeeklyView.vue` - 周视图
- `TaskCalendarMini.vue` - 迷你日历

### 5.2 统计模块 (StatsView)

**主要功能：**
- 任务完成统计卡片
- ECharts 图表可视化
- 连续打卡天数
- 积分趋势图

### 5.3 用户模块 (UserView)

**主要功能：**
- 用户信息展示
- 等级进度条
- 成就徽章墙
- 积分详情

### 5.4 日志模块 (LogView)

**主要功能：**
- 日志树形展示
- 日志条目详情
- 按日期筛选

### 5.5 设置模块 (SettingsView)

**主要功能：**
- 数据导入/导出
- 清除数据
- 应用配置

---

## 六、状态管理 (Pinia Stores)

### 6.1 taskStore

| 方法 | 类型 | 说明 |
|------|------|------|
| `tasks` | State | 任务列表 |
| `records` | State | 打卡记录列表 |
| `activeTasks` | Getter | 活跃任务 |
| `addTask()` | Action | 创建任务 |
| `updateTask()` | Action | 更新任务 |
| `deleteTask()` | Action | 删除任务 |
| `addRecord()` | Action | 添加打卡记录 |
| `getRecordByDate()` | Action | 按日期获取记录 |
| `getTotalEarnedPoints()` | Action | 获取总获得积分 |
| `isTaskCompletedOnDate()` | Action | 判断某日是否完成 |
| `isTaskFullyCompleted()` | Action | 判断是否完全完成 |

### 6.2 userStore

| 方法 | 类型 | 说明 |
|------|------|------|
| `user` | State | 当前用户 |
| `achievements` | State | 成就列表 |
| `level` | Getter | 等级信息 |
| `initUser()` | Action | 初始化用户 |
| `addPoints()` | Action | 增加积分 |

### 6.3 其他 Store

- **statsStore** - 统计数据
- **logStore** - 日志数据
- **settingsStore** - 应用设置

---

## 七、工具函数 (Utils)

| 文件 | 函数 | 说明 |
|------|------|------|
| `date.ts` | `formatDate()` | 日期格式化 |
| `date.ts` | `isToday/isPast/isFuture` | 日期判断 |
| `points.ts` | `calculatePoints()` | 积分计算 |
| `points.ts` | `getLevelByPoints()` | 等级查询 |
| `storage.ts` | `getStorage/setStorage()` | 本地存储读写 |
| `uuid.ts` | `generateUUID()` | UUID生成 |
| `import.ts` | 数据导入功能 | |
| `export.ts` | 数据导出功能 | |

---

## 八、本地存储结构

应用使用 `localStorage` 持久化以下数据：

| Key | 类型 | 说明 |
|-----|------|------|
| `user` | User | 用户信息 |
| `tasks` | Task[] | 任务列表 |
| `records` | CheckRecord[] | 打卡记录 |
| `achievements` | Achievement[] | 成就列表 |
| `settings` | object | 应用设置 |

---

## 九、项目目录结构

```
src/
├── assets/
│   └── styles/
│       ├── variables.scss    # SCSS变量（樱花配色等）
│       └── mixins.scss       # SCSS混入（glass-card等）
├── components/
│   ├── common/               # 公共组件
│   │   ├── AppHeader.vue     # 顶部导航栏
│   │   ├── AppIcon.vue       # 图标组件
│   │   ├── AnimeButton.vue   # 动画按钮
│   │   ├── AnimeCard.vue     # 动画卡片
│   │   ├── ContextMenu.vue   # 右键菜单
│   │   └── MagneticCursor.vue# 磁吸光标
│   └── task/                 # 任务相关组件
│       ├── TaskCard.vue
│       ├── TaskDetail.vue
│       ├── TaskCreateForm.vue
│       ├── TaskEditModal.vue
│       ├── TaskWeeklyView.vue
│       └── TaskCalendarMini.vue
├── stores/                   # Pinia状态管理
│   ├── index.ts
│   ├── task.ts
│   ├── user.ts
│   ├── stats.ts
│   ├── log.ts
│   └── settings.ts
├── types/                    # TypeScript类型定义
│   ├── index.ts
│   ├── task.ts
│   ├── user.ts
│   ├── achievement.ts
│   ├── stats.ts
│   ├── log.ts
│   └── settings.ts
├── utils/                    # 工具函数
│   ├── date.ts
│   ├── points.ts
│   ├── storage.ts
│   ├── uuid.ts
│   ├── import.ts
│   └── export.ts
├── views/                    # 页面视图
│   ├── LayoutView.vue
│   ├── WelcomeView.vue
│   ├── TaskView.vue
│   ├── StatsView.vue
│   ├── UserView.vue
│   ├── LogView.vue
│   └── SettingsView.vue
├── App.vue
├── main.ts
└── router/
    └── index.ts
```

---

## 十、开发指南

### 10.1 环境要求
- Node.js >= 18.x
- npm 或 pnpm

### 10.2 安装运行
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```

### 10.3 代码规范
- 使用 TypeScript 开发
- 组件命名采用 PascalCase
- 使用 Composition API (`<script setup>`)
- 样式使用 SCSS + BEM 命名风格

### 10.4 注意事项
- 所有数据通过 localStorage 持久化，无需后端服务
- 日期统一使用 Day.js 处理
- UUID 使用自定义生成器
- UI 风格保持樱花主题一致性

---

## 十一、接口对接预留

如需接入后端 API，建议在 `utils/` 下新增 `api.ts`：

```typescript
// 预留接口示例
const api = {
  // 用户相关
  getUser: () => GET('/api/user'),
  updateUser: (data) => PUT('/api/user', data),
  
  // 任务相关
  getTasks: () => GET('/api/tasks'),
  createTask: (data) => POST('/api/tasks', data),
  updateTask: (id, data) => PUT(`/api/tasks/${id}`, data),
  deleteTask: (id) => DELETE(`/api/tasks/${id}`),
  
  // 记录相关
  getRecords: (taskId) => GET(`/api/tasks/${taskId}/records`),
  addRecord: (data) => POST('/api/records', data),
}
```

---

**文档版本**: v1.0
**创建时间**: 2026-04-05
**项目地址**: c:\Users\vitoriga\OneDrive\Desktop\kb\ai\VigaPlanner
