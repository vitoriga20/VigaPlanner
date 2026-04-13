# Tasks

## 阶段一：项目框架初始化

- [x] Task 1: 创建 Vue 3 + TypeScript + Vite 项目
  - [x] SubTask 1.1: 使用 pnpm create vite 初始化项目
  - [x] SubTask 1.2: 配置 TypeScript（tsconfig.json）
  - [x] SubTask 1.3: 配置 Vite（vite.config.ts）
  - [x] SubTask 1.4: 安装核心依赖（vue-router、pinia、element-plus、echarts、dayjs、lodash-es）
  - [x] SubTask 1.5: 配置 SCSS 支持

- [x] Task 2: 创建项目目录结构
  - [x] SubTask 2.1: 创建 src/assets/styles 目录
  - [x] SubTask 2.2: 创建 src/components 目录结构（common、task、log、stats、user）
  - [x] SubTask 2.3: 创建 src/views 目录
  - [x] SubTask 2.4: 创建 src/stores 目录
  - [x] SubTask 2.5: 创建 src/utils 目录
  - [x] SubTask 2.6: 创建 src/types 目录
  - [x] SubTask 2.7: 创建 src/router 目录

- [x] Task 3: 定义 TypeScript 类型
  - [x] SubTask 3.1: 创建 types/user.ts（User 接口）
  - [x] SubTask 3.2: 创建 types/task.ts（Task、EvaluationDimension、CheckRecord、DimensionScore 接口）
  - [x] SubTask 3.3: 创建 types/log.ts（TimeLog、LogEntry 接口）
  - [x] SubTask 3.4: 创建 types/stats.ts（统计相关类型）
  - [x] SubTask 3.5: 创建 types/index.ts（统一导出）

- [x] Task 4: 创建工具函数
  - [x] SubTask 4.1: 创建 utils/uuid.ts（UUID 生成）
  - [x] SubTask 4.2: 创建 utils/storage.ts（LocalStorage 封装）
  - [x] SubTask 4.3: 创建 utils/date.ts（日期处理工具）
  - [x] SubTask 4.4: 创建 utils/points.ts（积分计算）
  - [x] SubTask 4.5: 创建 utils/export.ts（数据导出）
  - [x] SubTask 4.6: 创建 utils/import.ts（数据导入）

- [x] Task 5: 配置路由系统
  - [x] SubTask 5.1: 创建 router/index.ts
  - [x] SubTask 5.2: 配置路由守卫（首次使用检测）

- [x] Task 6: 配置状态管理
  - [x] SubTask 6.1: 创建 stores/index.ts
  - [x] SubTask 6.2: 创建 stores/user.ts（用户状态）
  - [x] SubTask 6.3: 创建 stores/task.ts（任务状态）
  - [x] SubTask 6.4: 创建 stores/log.ts（日志状态）
  - [x] SubTask 6.5: 创建 stores/stats.ts（统计状态）
  - [x] SubTask 6.6: 创建 stores/settings.ts（设置状态）

## 阶段二：动漫风格 UI 实现

- [x] Task 7: 创建全局样式
  - [x] SubTask 7.1: 创建 assets/styles/variables.scss（颜色变量、樱花色板）
  - [x] SubTask 7.2: 创建 assets/styles/mixins.scss（玻璃拟态混入）
  - [x] SubTask 7.3: 创建 assets/styles/global.scss（全局样式、动画）
  - [x] SubTask 7.4: 创建 assets/styles/anime.scss（动漫风格特效）

- [x] Task 8: 实现樱花飘落动画
  - [x] SubTask 8.1: 创建 components/common/SakuraRain.vue（Canvas 樱花飘落）
  - [x] SubTask 8.2: 创建 components/common/CursorSakura.vue（光标樱花跟随）

- [x] Task 9: 实现磁性光标效果
  - [x] SubTask 9.1: 创建 components/common/MagneticCursor.vue（磁性光标组件）

- [x] Task 10: 创建基础布局组件
  - [x] SubTask 10.1: 创建 components/common/AppHeader.vue（顶部标题栏）
  - [x] SubTask 10.2: 创建 components/common/AppSidebar.vue（左侧边栏）
  - [x] SubTask 10.3: 创建 components/common/AnimeCard.vue（玻璃拟态卡片）
  - [x] SubTask 10.4: 创建 components/common/AnimeButton.vue（动漫风格按钮）
  - [x] SubTask 10.5: 创建 components/common/Loading.vue（加载动画）

- [x] Task 11: 创建 App.vue 和主布局
  - [x] SubTask 11.1: 创建 App.vue（集成樱花动画、磁性光标）
  - [x] SubTask 11.2: 创建 main.ts（入口文件）

## 阶段三：首次使用引导

- [x] Task 12: 创建首次使用引导页面
  - [x] SubTask 12.1: 创建 views/WelcomeView.vue（欢迎页面）
  - [x] SubTask 12.2: 实现昵称设置功能
  - [x] SubTask 12.3: 实现头像选择功能
  - [x] SubTask 12.4: 实现用户数据初始化

## 阶段四：任务模块

- [x] Task 13: 创建任务相关组件
  - [x] SubTask 13.1: 创建 components/task/TaskCard.vue（任务卡片）
  - [x] SubTask 13.2: 创建 components/task/TaskForm.vue（任务创建/编辑表单）
  - [x] SubTask 13.3: 创建 components/task/TaskDetail.vue（任务详情页）
  - [x] SubTask 13.4: 创建 components/task/TaskCalendar.vue（周视图日历）
  - [x] SubTask 13.5: 创建 components/task/TimePicker.vue（滚轮时间选择器）
  - [x] SubTask 13.6: 创建 components/task/DimensionForm.vue（评价维度设置）
  - [x] SubTask 13.7: 创建 components/task/TagFilter.vue（标签筛选栏）

- [x] Task 14: 创建任务页面
  - [x] SubTask 14.1: 创建 views/TaskView.vue（任务列表页）
  - [x] SubTask 14.2: 实现任务列表分类显示（今天/明后天/未来/已完成）
  - [x] SubTask 14.3: 实现任务创建功能
  - [x] SubTask 14.4: 实现任务编辑功能
  - [x] SubTask 14.5: 实现任务删除功能
  - [x] SubTask 14.6: 实现任务打卡功能（维度评分）
  - [x] SubTask 14.7: 实现周视图切换

## 阶段五：日志模块

- [x] Task 15: 创建日志相关组件
  - [x] SubTask 15.1: 创建 components/log/LogTree.vue（日志树）
  - [x] SubTask 15.2: 创建 components/log/LogEditor.vue（日志编辑器）
  - [x] SubTask 15.3: 创建 components/log/LogEntry.vue（日志条目）
  - [x] SubTask 15.4: 创建 components/log/LogSearch.vue（日志搜索）

- [x] Task 16: 创建日志页面
  - [x] SubTask 16.1: 创建 views/LogView.vue（日志主页面）
  - [x] SubTask 16.2: 实现日志树导航（年-月-日层级）
  - [x] SubTask 16.3: 实现日志创建功能
  - [x] SubTask 16.4: 实现日志编辑功能
  - [x] SubTask 16.5: 实现日志删除功能
  - [x] SubTask 16.6: 实现日志搜索功能

## 阶段六：统计模块

- [x] Task 17: 创建统计相关组件
  - [x] SubTask 17.1: 创建 components/stats/StatsChart.vue（ECharts 图表组件）
  - [x] SubTask 17.2: 创建 components/stats/StatsCard.vue（统计卡片）
  - [x] SubTask 17.3: 创建 components/stats/ProgressRing.vue（环形进度条）

- [x] Task 18: 创建统计页面
  - [x] SubTask 18.1: 创建 views/StatsView.vue（统计页面）
  - [x] SubTask 18.2: 实现今日完成率统计
  - [x] SubTask 18.3: 实现积分趋势图（折线图）
  - [x] SubTask 18.4: 实现任务分类分布（饼图）

## 阶段七：用户中心模块

- [x] Task 19: 创建用户相关组件
  - [x] SubTask 19.1: 创建 components/user/LevelBadge.vue（等级徽章）
  - [x] SubTask 19.2: 创建 components/user/AchievementList.vue（成就列表）
  - [x] SubTask 19.3: 创建 components/user/UserAvatar.vue（用户头像）

- [x] Task 20: 创建用户页面
  - [x] SubTask 20.1: 创建 views/UserView.vue（个人中心）
  - [x] SubTask 20.2: 实现个人信息显示
  - [x] SubTask 20.3: 实现数据导出功能
  - [x] SubTask 20.4: 实现数据导入功能
  - [x] SubTask 20.5: 创建 views/SettingsView.vue（设置页面）

## 阶段八：积分与等级系统

- [x] Task 21: 实现积分系统
  - [x] SubTask 21.1: 实现积分计算逻辑（维度评分加权）
  - [x] SubTask 21.2: 实现连续打卡奖励
  - [x] SubTask 21.3: 实现积分更新用户状态

- [x] Task 22: 实现等级系统
  - [x] SubTask 22.1: 定义等级规则（10级）
  - [x] SubTask 22.2: 实现等级晋升检测
  - [x] SubTask 22.3: 实现等级称号显示

- [x] Task 23: 实现成就系统
  - [x] SubTask 23.1: 定义成就徽章规则
  - [x] SubTask 23.2: 实现成就解锁检测
  - [x] SubTask 23.3: 实现成就通知

## 阶段九：完善与测试

- [x] Task 24: 完善响应式布局
  - [x] SubTask 24.1: 实现移动端适配
  - [x] SubTask 24.2: 实现侧边栏折叠

- [x] Task 25: 错误处理与优化
  - [x] SubTask 25.1: 添加全局错误处理
  - [x] SubTask 25.2: 添加加载状态
  - [x] SubTask 25.3: 添加空状态提示

- [x] Task 26: 最终验证
  - [x] SubTask 26.1: 验证所有功能正常工作
  - [x] SubTask 26.2: 验证数据持久化
  - [x] SubTask 26.3: 验证导入导出功能

# Task Dependencies

- [Task 2] depends on [Task 1]
- [Task 3] depends on [Task 2]
- [Task 4] depends on [Task 3]
- [Task 5] depends on [Task 2]
- [Task 6] depends on [Task 3, Task 4]
- [Task 7] depends on [Task 2]
- [Task 8] depends on [Task 7]
- [Task 9] depends on [Task 7]
- [Task 10] depends on [Task 7]
- [Task 11] depends on [Task 8, Task 9, Task 10]
- [Task 12] depends on [Task 6, Task 11]
- [Task 13] depends on [Task 6, Task 10]
- [Task 14] depends on [Task 13]
- [Task 15] depends on [Task 6, Task 10]
- [Task 16] depends on [Task 15]
- [Task 17] depends on [Task 6, Task 10]
- [Task 18] depends on [Task 17]
- [Task 19] depends on [Task 6, Task 10]
- [Task 20] depends on [Task 19]
- [Task 21] depends on [Task 6, Task 14]
- [Task 22] depends on [Task 21]
- [Task 23] depends on [Task 21, Task 22]
- [Task 24] depends on [Task 11, Task 14, Task 16, Task 18, Task 20]
- [Task 25] depends on [Task 24]
- [Task 26] depends on [Task 25]
