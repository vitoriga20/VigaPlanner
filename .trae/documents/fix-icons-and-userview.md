# VigaPlanner 修复计划：SVG图标替换 + UserView加载错误修复

## 问题分析

### 问题1：UserView.vue 动态导入失败
**根因**：[import.ts](src/utils/import.ts#L1) 导入了 `ExportData` 类型，但该类型在 [export.ts](src/utils/export.ts#L4) 中是 **内部 interface，未导出**。TypeScript 编译失败导致 Vite 无法生成 UserView.vue 的动态 chunk。

```
import.ts L1: import type { ExportData } from './export'  ❌ ExportData 未被 export
export.ts L4: interface ExportData { ... }               ❌ 缺少 export 关键字
```

### 问题2：全项目 Emoji 图标需替换为 SVG
当前所有页面/组件均使用 emoji 作为图标，需要统一替换为内联 SVG 图标以保证跨平台一致性。

---

## 任务一：修复 UserView.vue 加载错误

### 步骤 1.1：修复 ExportData 类型导出
- **文件**: [src/utils/export.ts](src/utils/export.ts)
- **操作**: 将 `interface ExportData` 改为 `export interface ExportData`

### 步骤 1.2：验证修复
- 确认 `import.ts` 的类型引用正确
- 确认 UserView.vue 及其依赖链无编译错误

---

## 任务二：Emoji 图标 → SVG 图标替换

### 策略说明
- 创建统一的 SVG Icon 组件 `src/components/common/AppIcon.vue`
- 使用内联 SVG（不引入外部图标库，保持轻量）
- 按功能分类定义图标：导航、操作、状态、成就等
- 通过 `name` prop 引用图标，支持 `size` 和 `color` 自定义

### 步骤 2.1：创建 AppIcon 组件
- **新建文件**: `src/components/common/AppIcon.vue`
- **内容**: 包含所有需要的 SVG 图标映射表
- **支持的图标名称**（覆盖全部 emoji）:

| 图标名 | 替代原 Emoji | 用途 |
|--------|-------------|------|
| `task` | 📋 | 任务/清单 |
| `log` | 📝 | 日志/笔记 |
| `stats` | 📊 | 统计/图表 |
| `user` | 👤 | 用户/个人 |
| `sakura` | 🌸 | 品牌/樱花 |
| `check` | ✅ | 完成/确认 |
| `star` | ⭐ | 星星/积分 |
| `trophy` | 🏆 | 成就/奖杯 |
| `search` | 🔍 | 搜索 |
| `edit` | ✏️ | 编辑 |
| `download` | 📥 | 导入/下载 |
| `upload` | 📊(导出) | 导出/上传 |
| `trash` | 🗑️ | 删除 |
| `file` | 📄 | 文件/日志条目 |
| `book` | 📚 | 学习 |
| `run` | 🏃 | 运动 |
| `read-book` | 📖 | 阅读 |
| `work` | 💼 | 工作 |
| `sprout` | 🌱 | 初次打卡 |
| `fire` | 🔥 | 连续打卡 |
| `plus` | + | 新建/添加 |

### 步骤 2.2：逐文件替换 Emoji（共 14 个文件）

#### 2.2.1 公共组件（4个文件）
| 文件 | 替换的 Emoji |
|------|-------------|
| [AppSidebar.vue](src/components/common/AppSidebar.vue) | 📋→task, 📝→log, 📊→stats, 👤→user |
| [AppHeader.vue](src/components/common/AppHeader.vue) | 🌸→sakura |

#### 2.2.2 视图页面（7个文件）
| 文件 | 替换的 Emoji |
|------|-------------|
| [TaskView.vue](src/views/TaskView.vue) | 📋→task |
| [LogView.vue](src/views/LogView.vue) | 📝→log, 🔍→search, 📝→log |
| [StatsView.vue](src/views/StatsView.vue) | 📊→stats, ✅→check, ⭐→star, 🏆→trophy, 📋→task |
| [UserView.vue](src/views/UserView.vue) | 👤→user, ✏️→edit, 📊→upload, 📥→download |
| [WelcomeView.vue](src/views/WelcomeView.vue) | 🌸→sakura, 📋→task, 📝→log, 📊→stats, 🏆→trophy |
| [SettingsView.vue](src/views/SettingsView.vue） | （当前为空占位，暂无需改）|

#### 2.2.3 业务组件（6个文件）
| 文件 | 替换的 Emoji |
|------|-------------|
| [TaskForm.vue](src/components/task/TaskForm.vue) | 📚→book, 🏃→run, 📖→read-book, 💼→work, ⭐→star |
| [LogTree.vue](src/components/log/LogTree.vue) | 📄→file |
| [LogEntry.vue](src/components/log/LogEntry.vue) | ✏️→edit, 🗑️→trash |
| [AchievementList.vue](src/components/user/AchievementList.vue) | 🏆→trophy, 🌱→sprout, 🔥→fire, 📝→log, ⭐→star |
| [StatsCard.vue](src/components/stats/StatsCard.vue) | icon prop 改为渲染 AppIcon |

### 步骤 2.3：样式适配
- 调整 `.nav-icon`、`.card-icon`、`.achievement-icon` 等 CSS 类的尺寸以匹配 SVG
- 确保 SVG 颜色继承或通过 props 正确传递

---

## 执行顺序

1. **先修 Bug**（任务一）：修复 ExportData 导出 → 立即解决 UserView 无法进入的问题
2. **再改图标**（任务二）：创建 AppIcon 组件 → 逐文件替换 → 样式微调
3. **最后验证**：启动 dev server → 测试所有页面路由 → 确认图标显示正常

## 验证标准
- [ ] 点击"用户"侧边栏菜单能正常进入 UserView 页面
- [ ] 所有页面的 emoji 图标已替换为 SVG
- [ ] 无 TypeScript 编译错误
- [ ] 无控制台报错
