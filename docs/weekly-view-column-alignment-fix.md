# 周视图列对齐问题分析与修复

## 问题描述

在 VigaPlanner 应用的周视图（Weekly View）中，日期头部（周一到周日）与任务区域存在列不对齐的问题。

### 现象

- 日期头部显示7列（周一到周日）
- 任务区域视觉上看起来只有5列或列宽不一致
- 日期和任务没有正确对应，存在错位现象

### 影响范围

- 文件：`src/components/task/TaskWeeklyView.vue`
- 功能：周视图的任务展示

---

## 问题根因分析

### 1. 独立 Grid 容器导致的列宽不一致

原始代码中，`.grid-header` 和 `.grid-body` 是**两个独立的 CSS Grid 容器**：

```scss
.grid-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);  // 独立计算列宽
}

.grid-body {
  display: grid;
  grid-template-columns: repeat(7, 1fr);  // 独立计算列宽
}
```

虽然两者都设置了 `repeat(7, 1fr)`，但由于它们是**独立的 Grid 上下文**，每个容器会根据自身内容独立计算 `1fr` 的实际像素宽度。

### 2. 内容差异导致计算结果不同

- **grid-header**：只包含简短的日期文字（如"周一"、"4/9"），内容宽度较小
- **grid-body**：包含任务卡片，标题可能很长（如"提高debug的能力"），内容宽度较大

当 body 中的任务卡片内容比 header 的日期文字宽时，body 的列会被撑开，而 header 的列保持较窄，导致两者的列宽不一致。

### 3. 任务卡片宽度不固定

任务卡片 `.task-item` 没有设置固定宽度，长标题会撑开卡片，进而撑开整列：

```scss
.task-item {
  // 原来没有宽度限制
  padding: $spacing-sm;
  // ...
}
```

---

## 修复方案

### 修复一：使用 CSS Subgrid 统一列宽

将 `.week-grid` 改为统一的 Grid 容器，让 header 和 body 共享同一套列定义：

```scss
.week-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);  // 父容器定义列宽
  grid-template-rows: auto 1fr;
  // ...
}

.grid-header {
  grid-column: 1 / -1;           // 跨越全部7列
  display: grid;
  grid-template-columns: subgrid; // 继承父容器的列定义
}

.grid-body {
  grid-column: 1 / -1;           // 跨越全部7列
  display: grid;
  grid-template-columns: subgrid; // 继承父容器的列定义
}
```

**技术原理**：`subgrid` 是 CSS Grid Level 2 的特性，它让子网格继承父网格的列/行定义，而不是自己重新计算。这样无论 header 和 body 的内容差异多大，它们的列宽都绝对一致。

### 修复二：限制任务卡片最大宽度

给任务卡片设置固定宽度，避免长标题撑开列：

```scss
.task-item {
  width: 100%;
  max-width: 5.6em;           // 约4个中文字符宽度
  box-sizing: border-box;     // padding 不额外增加宽度
  // ...
}
```

配合已有的 `text-overflow: ellipsis` 和 `white-space: nowrap`，超出部分会自动显示为省略号。

### 修复三：响应式适配

移动端也需要保持列宽一致：

```scss
@media (max-width: 768px) {
  .week-grid {
    overflow-x: auto;
    grid-template-columns: repeat(7, minmax(85px, 1fr));
  }
}
```

---

## 完整修改对比

### 修改前

```scss
.week-grid {
  display: flex;
  flex-direction: column;
  gap: 1px;
  // ...
}

.grid-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}

.grid-body {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
}

.task-item {
  padding: $spacing-sm;
  // 无宽度限制
}
```

### 修改后

```scss
.week-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: auto 1fr;
  // ...
}

.grid-header {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid;
}

.grid-body {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid;
}

.task-item {
  padding: $spacing-sm;
  width: 100%;
  max-width: 5.6em;
  box-sizing: border-box;
}
```

---

## 改进建议

### 1. 组件设计层面

**统一使用单一 Grid 容器**：在设计需要多行对齐的布局时，优先考虑使用单一 Grid 容器 + `subgrid`，而不是多个独立的 Grid 容器。

### 2. 内容宽度控制

**设置合理的宽度限制**：对于可能包含不定长内容的卡片/列表项，应该设置 `max-width`，避免内容撑开布局。

### 3. 响应式设计

**移动端适配**：使用 `minmax()` 函数确保在小屏幕下列不会太窄，同时保持横向滚动能力。

### 4. 代码审查要点

在审查类似布局代码时，注意检查：
- 多个 Grid 容器是否需要共享列定义
- 是否有内容可能撑开布局
- 响应式断点下的表现

---

## 技术知识

### CSS Subgrid 浏览器兼容性

| 浏览器 | 最低版本 |
|--------|----------|
| Chrome | 117+ |
| Firefox | 71+ |
| Safari | 16+ |
| Edge | 117+ |

现代主流浏览器均已支持，可以放心使用。

### 相关 CSS 属性

- `grid-template-columns: subgrid` - 子网格继承父网格的列定义
- `grid-column: 1 / -1` - 跨越从第一列到最后一列
- `minmax(min, max)` - 定义最小最大值范围
- `text-overflow: ellipsis` - 文本溢出显示省略号

---

## 参考文件

- 修改文件：`src/components/task/TaskWeeklyView.vue`
- 修复日期：2026-04-09
