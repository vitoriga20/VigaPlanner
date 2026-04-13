# 磁性光标功能优化与 Bug 修复

## 一、问题描述

用户对磁性光标组件提出了以下 5 项改进需求：

| 序号 | 需求 | 原状态 | 期望状态 |
|------|------|--------|----------|
| 1 | 光标形状 | 默认为 `40×20` 矩形 | 未激活时为 `40×40` 正方形，激活时根据按钮形状自适应 |
| 2 | 登录后光标状态 | 登录后光标一直保持激活状态 | 登录后光标应恢复未激活状态 |
| 3 | 未激活动画 | 无动画 | 未激活时光标框框缓慢自转 |
| 4 | 激活触发元素 | 仅监听 `.anime-btn, button, input, textarea` | 扩展到所有交互元素 |
| 5 | 鼠标图标 | 系统默认鼠标指针可见 | 隐藏系统鼠标，只保留自定义光标 |

---

## 二、问题分析

### 2.1 光标形状问题

**原代码逻辑**（[MagneticCursor.vue](../src/components/common/MagneticCursor.vue#L22-25)）：

```typescript
let currentWidth = 40
let currentHeight = 20    // 矩形：高度小于宽度
let targetWidth = 40
let targetHeight = 20
```

激活时计算方式：

```typescript
targetWidth = rect.width + 16
targetHeight = rect.height + 12   // 高度偏移量不同
```

**问题**：默认状态是矩形，且激活时宽高偏移量不一致，导致视觉效果不统一。

---

### 2.2 登录后光标一直激活（核心 Bug）

**问题复现路径**：

```
用户在登录按钮上悬停
    ↓
光标进入激活状态（isHovering = true, hoverElement = 登录按钮）
    ↓
用户点击登录按钮
    ↓
登录成功，router.push('/tasks') 页面跳转
    ↓
登录按钮从 DOM 中移除
    ↓
mouseleave 事件永远不会触发（元素已不存在）
    ↓
isHovering 永远保持 true，光标一直处于激活状态
```

**根本原因**：

原代码使用 `mouseenter/mouseleave` 事件监听器直接绑定到各个元素上：

```typescript
buttons.forEach(btn => {
  btn.addEventListener('mouseenter', () => {
    isHovering = true
    // ...
  })
  btn.addEventListener('mouseleave', () => {
    isHovering = false
    // ...
  })
})
```

当元素在 `mouseenter` 触发后、`mouseleave` 触发前被移除（如页面跳转导致 DOM 变化），`mouseleave` 事件永远不会触发，导致状态无法重置。

---

### 2.3 未激活动画缺失

原代码中 `.cursor-ring` 没有任何动画效果，静态显示。

---

### 2.4 激活触发元素覆盖不全

**原选择器**：

```typescript
const buttons = document.querySelectorAll('.anime-btn, button')
const inputs = document.querySelectorAll('input, textarea')
```

**遗漏的交互元素**：

| 元素 | 类名 | 所在页面 |
|------|------|----------|
| 视图切换按钮 | `.toggle-btn` | TaskView |
| 图表时间切换 | `.chart-tab` | StatsView |
| 侧边栏导航 | `.nav-item` | AppSidebar |
| 折叠按钮 | `.collapse-btn` | AppSidebar |
| 任务分区标题 | `.section-header` | TaskView |
| 密码显示切换 | `.password-toggle` | LoginView |
| 链接 | `a` | 全局 |
| ARIA 按钮 | `[role="button"]` | 全局 |

---

### 2.5 系统鼠标指针可见

原代码没有隐藏系统默认鼠标指针，导致自定义光标和系统鼠标同时显示。

---

## 三、修复方案

### 3.1 光标形状修复

**修改点**：将默认尺寸改为正方形，激活时根据按钮实际尺寸计算

```typescript
// 默认状态：正方形
let currentWidth = 40
let currentHeight = 40
let targetWidth = 40
let targetHeight = 40

// 激活状态：根据按钮实际形状
targetWidth = rect.width + 16
targetHeight = rect.height + 16
```

---

### 3.2 登录后光标状态修复

采用**双重保障**策略：

#### 方案一：事件委托（Event Delegation）

将事件监听器绑定到 `document` 上，而不是单个元素：

```typescript
const onDocumentMouseOver = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  const interactive = isInteractiveElement(target)
  if (interactive) {
    isHovering = true
    hoverElement = interactive
    // ...
  }
}

const onDocumentMouseOut = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  const interactive = isInteractiveElement(target)
  if (interactive) {
    const related = e.relatedTarget as HTMLElement | null
    const relatedInteractive = isInteractiveElement(related)
    if (!relatedInteractive) {
      isHovering = false
      hoverElement = null
      // ...
    }
  }
}

onMounted(() => {
  document.addEventListener('mouseover', onDocumentMouseOver)
  document.addEventListener('mouseout', onDocumentMouseOut)
})
```

**优点**：
- 新增 DOM 元素自动被识别，无需重新绑定
- 路由切换后不需要重新设置监听器

#### 方案二：路由变化重置

监听路由变化，每次切换时重置光标状态：

```typescript
import { useRouter } from 'vue-router'

const router = useRouter()
const resetCursorState = () => {
  isHovering = false
  hoverElement = null
  ring.value?.classList.remove('hover', 'magnetic')
  targetWidth = 40
  targetHeight = 40
}

onMounted(() => {
  router.afterEach(() => {
    resetCursorState()
  })
})
```

---

### 3.3 未激活动画添加

添加 CSS 旋转动画：

```scss
.cursor-ring {
  animation: slow-spin 8s linear infinite;
}

.cursor-ring.hover,
.cursor-ring.magnetic {
  animation: none;  // 激活时停止旋转
}

@keyframes slow-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}
```

---

### 3.4 激活触发元素扩展

**新选择器**：

```typescript
const interactiveSelector = `
  .anime-btn, 
  button, 
  input, 
  textarea, 
  .toggle-btn, 
  .chart-tab, 
  .nav-item, 
  .collapse-btn, 
  .section-header, 
  .password-toggle, 
  a, 
  [role="button"]
`
```

**辅助函数**：向上遍历 DOM 树查找交互元素

```typescript
const isInteractiveElement = (el: HTMLElement | null): HTMLElement | null => {
  let current = el
  while (current && current !== document.body) {
    if (current.matches?.(interactiveSelector)) {
      return current
    }
    current = current.parentElement
  }
  return null
}
```

---

### 3.5 隐藏系统鼠标指针

在全局样式中添加：

```scss
// global.scss
html,
body {
  cursor: none;
}
```

在光标组件中也添加：

```scss
#magnetic-cursor {
  cursor: none;
}
```

---

## 四、完整修改对比

### 修改文件清单

| 文件 | 修改内容 |
|------|----------|
| `src/components/common/MagneticCursor.vue` | 核心逻辑重构 |
| `src/assets/styles/global.scss` | 添加 `cursor: none` |

### 关键代码变更

**Before**（原代码）：

```typescript
const setupHoverListeners = () => {
  const buttons = document.querySelectorAll('.anime-btn, button')
  const inputs = document.querySelectorAll('input, textarea')
  
  buttons.forEach(btn => {
    btn.addEventListener('mouseenter', () => { /* ... */ })
    btn.addEventListener('mouseleave', () => { /* ... */ })
  })
  // ...
}

onMounted(() => {
  setTimeout(setupHoverListeners, 100)
})
```

**After**（新代码）：

```typescript
const interactiveSelector = '.anime-btn, button, input, textarea, .toggle-btn, .chart-tab, .nav-item, .collapse-btn, .section-header, .password-toggle, a, [role="button"]'

const onDocumentMouseOver = (e: MouseEvent) => { /* 事件委托 */ }
const onDocumentMouseOut = (e: MouseEvent) => { /* 事件委托 */ }

onMounted(() => {
  document.addEventListener('mouseover', onDocumentMouseOver)
  document.addEventListener('mouseout', onDocumentMouseOut)
  router.afterEach(() => resetCursorState())
})
```

---

## 五、改进建议

### 5.1 性能优化

当前实现在每次 `mouseover/mouseout` 时都会调用 `isInteractiveElement()` 进行 DOM 遍历。对于复杂页面，可以考虑：

1. **缓存匹配结果**：使用 `WeakMap` 缓存元素是否为交互元素
2. **使用事件委托 + 冒泡捕获**：在捕获阶段处理，减少冒泡开销

```typescript
const interactiveCache = new WeakMap<HTMLElement, boolean>()

const isInteractiveElement = (el: HTMLElement | null): HTMLElement | null => {
  let current = el
  while (current && current !== document.body) {
    if (interactiveCache.has(current)) {
      return interactiveCache.get(current) ? current : null
    }
    const isInteractive = current.matches?.(interactiveSelector)
    interactiveCache.set(current, !!isInteractive)
    if (isInteractive) return current
    current = current.parentElement
  }
  return null
}
```

### 5.2 可访问性考虑

隐藏系统鼠标可能影响用户体验，建议：

1. **提供开关选项**：在设置中允许用户禁用自定义光标
2. **检测用户偏好**：尊重 `prefers-reduced-motion` 设置

```typescript
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (prefersReducedMotion) {
  // 禁用旋转动画
  ring.value?.classList.add('no-animation')
}
```

### 5.3 移动端适配

自定义光标在移动端无意义，建议：

```typescript
onMounted(() => {
  // 检测是否为触摸设备
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
  if (isTouchDevice) return
  
  // 初始化光标...
})
```

### 5.4 动画性能

当前使用 CSS `animation` 实现旋转，建议使用 `will-change` 提示浏览器优化：

```scss
.cursor-ring {
  will-change: transform;
  animation: slow-spin 8s linear infinite;
}
```

---

## 六、测试验证

### 测试用例

| 测试项 | 操作步骤 | 预期结果 |
|--------|----------|----------|
| 默认形状 | 页面加载后观察光标 | 40×40 正方形，缓慢自转 |
| 登录跳转 | 在登录按钮上点击登录 | 跳转后光标恢复未激活状态 |
| 按钮悬停 | 悬停在任意按钮上 | 光标变成按钮形状，停止旋转 |
| 离开按钮 | 鼠标离开按钮 | 光标恢复正方形，开始自转 |
| 侧边栏导航 | 悬停在导航按钮上 | 光标激活 |
| 视图切换 | 点击视图切换按钮 | 光标正常激活/恢复 |

### 构建验证

```bash
npx vite build
# ✓ built in 1.91s
```

---

## 七、参考资料

- [MDN - Event Delegation](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events#event_delegation)
- [Vue Router - Navigation Guards](https://router.vuejs.org/guide/advanced/navigation-guards.html)
- [CSS Animation Performance](https://web.dev/animations-guide/)
