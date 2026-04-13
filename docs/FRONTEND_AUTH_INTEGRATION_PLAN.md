# 前端集成后端认证计划文档

## 一、项目概述

### 1.1 目标

将 VigaPlanner 前端从**本地存储模式**升级为**后端认证模式**，实现：
- 用户登录/登出功能
- JWT Token 认证
- 数据云同步到 MongoDB
- 多设备数据同步

### 1.2 当前状态

| 项目 | 当前状态 | 目标状态 |
|------|----------|----------|
| 用户数据 | localStorage | MongoDB (通过 API) |
| 认证方式 | 无需登录 | JWT Token |
| 数据同步 | 不支持 | 支持多设备同步 |

### 1.3 后端 API 已就绪

后端已实现完整的认证 API：

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/auth/login` | POST | 用户登录 |
| `/api/v1/auth/auto-login` | POST | 自动登录（使用 refreshToken） |
| `/api/v1/auth/refresh` | POST | 刷新 Token |
| `/api/v1/auth/logout` | POST | 退出登录 |
| `/api/v1/auth/password` | PUT | 修改密码 |

---

## 二、技术架构变更

### 2.1 新架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                        前端层 (Frontend)                             │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              Vue 3 + TypeScript + Vite                      │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐         │   │
│  │  │ 任务打卡 │  │ 时间日志 │  │ 数据统计 │  │ 个人中心│         │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └────────┘         │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            │                                        │
│                            │ HTTP API (axios)                       │
│                            ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                   API 服务层 (新增)                          │   │
│  │  ┌──────────────────────────────────────────────────────┐   │   │
│  │  │  axios 实例 + 请求拦截器 + 响应拦截器 + Token 管理    │   │   │
│  │  └──────────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                             │
                             │ HTTP
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        后端层 (Backend)                              │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              Koa + TypeScript + MongoDB                     │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐         │   │
│  │  │ 认证API  │  │ 任务API  │  │ 日志API  │  │ 用户API │         │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └────────┘         │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                            │                                        │
│                            ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                   MongoDB 数据库                             │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 新增依赖

```json
{
  "dependencies": {
    "axios": "^1.6.0"
  }
}
```

---

## 三、API 服务层设计

### 3.1 目录结构

```
src/
├── api/                      # API 服务层 (新增)
│   ├── index.ts             # API 入口
│   ├── request.ts           # axios 实例与拦截器
│   ├── auth.ts              # 认证相关 API
│   ├── task.ts              # 任务相关 API
│   ├── record.ts            # 记录相关 API
│   ├── log.ts               # 日志相关 API
│   └── user.ts              # 用户相关 API
├── stores/
│   ├── auth.ts              # 认证状态管理 (新增)
│   └── ...
└── types/
    └── api.ts               # API 响应类型 (新增)
```

### 3.2 axios 实例设计

```typescript
// src/api/request.ts
import axios from 'axios'

const request = axios.create({
  baseURL: 'http://localhost:3000/api/v1',
  timeout: 10000
})

// 请求拦截器：自动携带 Token
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器：处理 Token 过期
request.interceptors.response.use(
  response => response.data,
  async error => {
    if (error.response?.status === 401) {
      // Token 过期，尝试刷新
      // 或跳转登录页
    }
    return Promise.reject(error)
  }
)

export default request
```

### 3.3 认证 API 封装

```typescript
// src/api/auth.ts
import request from './request'
import type { LoginResponse, User } from '@/types/api'

export const authApi = {
  login(username: string, password: string): Promise<LoginResponse> {
    return request.post('/auth/login', { username, password })
  },
  
  autoLogin(refreshToken: string): Promise<LoginResponse> {
    return request.post('/auth/auto-login', { refreshToken })
  },
  
  refresh(refreshToken: string): Promise<{ token: string; refreshToken: string }> {
    return request.post('/auth/refresh', { refreshToken })
  },
  
  logout(): Promise<void> {
    return request.post('/auth/logout')
  }
}
```

### 3.4 API 响应类型

```typescript
// src/types/api.ts
export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
}

export interface LoginResponse {
  user: User
  token: string
  refreshToken: string
  expiresIn: string
}

export interface User {
  id: string
  username: string
  nickname: string
  avatar: string
  points: number
  totalPoints: number
  level: number
  settings: UserSettings
  createdAt: string
  lastLoginAt?: string
}
```

---

## 四、认证流程设计

### 4.1 登录流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   登录页面   │────>│  输入账密   │────>│  调用 API   │
└─────────────┘     └─────────────┘     └─────────────┘
                                               │
                                               ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  跳转首页   │<────│  存储 Token │<────│  返回用户   │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 4.2 自动登录流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   应用启动   │────>│ 检查 Token │────>│ Token 有效? │
└─────────────┘     └─────────────┘     └─────────────┘
                           │                    │
                           │                    ├─ 是 ─> 直接进入应用
                           │                    │
                           │                    └─ 否 ─> 检查 refreshToken
                           │                              │
                           │                              ├─ 有效 ─> 刷新 Token
                           │                              │
                           │                              └─ 无效 ─> 跳转登录页
                           ▼
                    ┌─────────────┐
                    │  跳转登录页  │
                    └─────────────┘
```

### 4.3 Token 存储策略

| 存储 | 内容 | 用途 |
|------|------|------|
| `localStorage.token` | JWT Token | API 请求认证 |
| `localStorage.refreshToken` | Refresh Token | 自动登录/刷新 |
| `localStorage.user` | 用户信息 | 前端展示 |

---

## 五、前端改动计划

### 5.1 新增文件

| 文件 | 说明 |
|------|------|
| `src/api/index.ts` | API 入口 |
| `src/api/request.ts` | axios 实例 |
| `src/api/auth.ts` | 认证 API |
| `src/stores/auth.ts` | 认证状态管理 |
| `src/types/api.ts` | API 类型定义 |
| `src/views/LoginView.vue` | 登录页面 |

### 5.2 修改文件

| 文件 | 改动说明 |
|------|----------|
| `src/router/index.ts` | 添加登录路由，修改路由守卫 |
| `src/stores/user.ts` | 改为从 API 获取用户数据 |
| `src/stores/task.ts` | 改为从 API 获取任务数据 |
| `src/stores/log.ts` | 改为从 API 获取日志数据 |
| `src/views/WelcomeView.vue` | 改为登录页或删除 |
| `src/App.vue` | 添加自动登录逻辑 |
| `package.json` | 添加 axios 依赖 |

### 5.3 路由守卫改动

```typescript
// src/router/index.ts
router.beforeEach(async (to, _from, next) => {
  const token = localStorage.getItem('token')
  const isLoggedIn = !!token
  
  if (to.meta.requiresAuth !== false && !isLoggedIn) {
    // 需要登录但未登录，跳转登录页
    next('/login')
  } else if (to.path === '/login' && isLoggedIn) {
    // 已登录访问登录页，跳转首页
    next('/tasks')
  } else {
    next()
  }
})
```

---

## 六、登录页面设计

### 6.1 UI 布局

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                     🌸 VigaPlanner                          │
│                                                             │
│                  ┌─────────────────────┐                   │
│                  │                     │                   │
│                  │    用户名            │                   │
│                  │  ┌───────────────┐  │                   │
│                  │  │               │  │                   │
│                  │  └───────────────┘  │                   │
│                  │                     │                   │
│                  │    密码              │                   │
│                  │  ┌───────────────┐  │                   │
│                  │  │ ••••••••      │  │                   │
│                  │  └───────────────┘  │                   │
│                  │                     │                   │
│                  │  ☐ 记住我           │                   │
│                  │                     │                   │
│                  │  ┌───────────────┐  │                   │
│                  │  │    登  录      │  │                   │
│                  │  └───────────────┘  │                   │
│                  │                     │                   │
│                  └─────────────────────┘                   │
│                                                             │
│                      v1.0.0                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 功能要点

- 用户名/密码输入框
- 记住我选项（控制 refreshToken 存储）
- 登录按钮（加载状态）
- 错误提示（密码错误等）
- 保持现有动漫风格 UI

---

## 七、任务分解

### 阶段一：基础设施 (预计 1-2 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 安装 axios | `pnpm add axios` | 待开始 |
| 创建 API 目录 | `src/api/` | 待开始 |
| 创建 axios 实例 | `request.ts` 含拦截器 | 待开始 |
| 创建 API 类型 | `types/api.ts` | 待开始 |
| 创建认证 API | `api/auth.ts` | 待开始 |

### 阶段二：认证状态管理 (预计 1-2 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 创建 auth store | 登录/登出/自动登录 | 待开始 |
| Token 管理 | 存储/获取/清除 | 待开始 |
| 自动登录逻辑 | App.vue 初始化 | 待开始 |

### 阶段三：登录页面 (预计 1-2 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 创建 LoginView | 登录页面组件 | 待开始 |
| 登录表单验证 | 用户名/密码校验 | 待开始 |
| 错误处理 | 登录失败提示 | 待开始 |
| 样式适配 | 动漫风格 | 待开始 |

### 阶段四：路由改造 (预计 0.5 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 添加登录路由 | `/login` | 待开始 |
| 修改路由守卫 | Token 检查 | 待开始 |
| 删除 WelcomeView | 或改造为登录页 | 待开始 |

### 阶段五：数据同步 (预计 2-3 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 改造 user store | 调用后端 API | 待开始 |
| 改造 task store | 调用后端 API | 待开始 |
| 改造 log store | 调用后端 API | 待开始 |
| 改造 record store | 调用后端 API | 待开始 |

### 阶段六：测试验证 (预计 1 小时)

| 任务 | 说明 | 状态 |
|------|------|------|
| 登录流程测试 | 正常登录/错误处理 | 待开始 |
| 自动登录测试 | 刷新页面保持登录 | 待开始 |
| Token 过期测试 | 自动刷新/跳转登录 | 待开始 |
| 数据同步测试 | CRUD 操作 | 待开始 |

---

## 八、风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| Token 过期处理不当 | 用户被强制登出 | 实现 Token 自动刷新机制 |
| 网络请求失败 | 功能不可用 | 添加重试机制和离线提示 |
| 跨域问题 | API 无法调用 | 后端已配置 CORS |
| 现有数据丢失 | 用户数据丢失 | 提供数据迁移脚本 |

---

## 九、后续优化

完成基础集成后可考虑：

1. **离线支持**：Service Worker + IndexedDB
2. **数据冲突处理**：多设备同步冲突解决
3. **记住我优化**：加密存储 refreshToken
4. **多标签页同步**：BroadcastChannel API

---

**文档版本**：v1.0  
**创建时间**：2026-04-06  
**预计工期**：6-10 小时
