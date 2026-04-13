# VigaPlanner 浏览器窗口最小化问题分析文档

**版本**: v1.0
**创建时间**: 2026-04-07
**问题简称**: browser-minimize-problem

---

## 一、问题现象描述

### 1.1 核心表现

用户在 VigaPlanner 界面（所有页面）时，浏览器窗口无法正常最小化：
- 点击任务栏上的浏览器最小化按钮后，窗口会立即重新弹出恢复
- 窗口最小化操作被"撤销"或"阻止"
- 其他网页不存在此问题，只有 VigaPlanner 会出现

### 1.2 影响范围

- 影响 VigaPlanner 应用的所有页面
- 触发条件：点击浏览器窗口最小化按钮
- 发生概率：100%（每次点击都会复现）

---

## 二、问题推测

### 2.1 初步分析

根据对 VigaPlanner 前端代码的分析，我推测问题可能由以下几个原因导致：

#### 推测 A：某个组件持续触发窗口获得焦点（Most Likely）

在 VigaPlanner 中存在多个高频更新的动画和交互组件：

1. **MagneticCursor 组件** ([src/components/common/MagneticCursor.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/MagneticCursor.vue))
   - 使用 `requestAnimationFrame` 进行持续的鼠标跟踪动画
   - 动画循环永不停止
   - z-index: 9999（最高层级）

2. **CursorSakura 组件** ([src/components/common/CursorSakura.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/CursorSakura.vue))
   - 监听 `mousemove` 事件
   - 持续创建/销毁 DOM 元素
   - z-index: 1001

3. **SakuraRain 组件** ([src/components/common/SakuraRain.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/SakuraRain.vue))
   - 使用 `requestAnimationFrame` 进行樱花飘落动画
   - 持续运行，永不停止
   - z-index: 1000

4. **TaskView 时间更新** ([src/views/TaskView.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/views/TaskView.vue#L204))
   - 使用 `setInterval` 每秒更新时间显示
   - 更新频率：每秒一次

#### 推测 B：某个定时操作触发了 focus/blur 事件

如果存在以下逻辑可能会导致问题：
- 定时器触发了 DOM 操作导致页面重新获得焦点
- visibilitychange 或页面可见性变化处理不当

### 2.2 最可能的原因

**MagneticCursor 组件是最可疑的罪魁祸首**，原因如下：

1. 它使用了最高 z-index (9999)
2. 它使用 `requestAnimationFrame` 进行无限循环动画
3. 它的动画持续监听和更新鼠标位置
4. 当窗口尝试最小化时，如果此时动画循环正在执行某些 DOM 操作，可能导致窗口被重新激活

### 2.3 为什么其他网站没有这个问题

VigaPlanner 相比普通网站有以下特殊之处：
- 多个 canvas 动画组件同时运行
- 持续运行的 requestAnimationFrame 循环
- 最高层级的交互元素（z-index: 9999）
- 复杂的鼠标跟踪交互

---

## 三、修改方案

### 3.1 方案一：优化 MagneticCursor 组件（推荐）

**原理**：当页面不可见时（用户最小化窗口），暂停动画循环

```typescript
// 在 MagneticCursor.vue 中添加 visibility handling
const handleVisibilityChange = () => {
  if (document.hidden) {
    // 页面不可见时停止动画
    cancelAnimationFrame(animationId)
  } else {
    // 页面恢复可见时重启动画
    animate()
  }
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  animate()
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  cancelAnimationFrame(animationId)
})
```

### 3.2 方案二：优化 SakuraRain 组件

**原理**：页面不可见时暂停 canvas 动画

```typescript
const handleVisibilityChange = () => {
  if (document.hidden) {
    cancelAnimationFrame(animationId)
  } else {
    animate()
  }
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  // ... 其余初始化
})

onUnmounted(() => {
  cancelAnimationFrame(animationId)
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
```

### 3.3 方案三：优化 CursorSakura 组件

**原理**：页面不可见时暂停鼠标事件监听和元素创建

```typescript
let isPageVisible = true

const onMouseMove = (e: MouseEvent) => {
  if (!isPageVisible) return
  // ... 其余逻辑
}

const handleVisibilityChange = () => {
  isPageVisible = !document.hidden
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
```

### 3.4 方案四：移除或禁用 MagneticCursor（保守方案）

如果上述方案无效，可以考虑在页面不可见时完全移除 MagneticCursor 组件：

```typescript
// 在 App.vue 中控制
const isPageVisible = ref(true)

const handleVisibilityChange = () => {
  isPageVisible.value = !document.hidden
}

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
```

---

## 四、验证方法

### 4.1 测试步骤

1. 打开 VigaPlanner 应用，进入任意页面
2. 确认樱花飘落动画和小熊掌游标动画正在运行
3. 点击浏览器窗口的最小化按钮
4. 观察窗口是否能够成功最小化而不会立即弹出

### 4.2 预期结果

修复后：
- 点击最小化按钮，窗口应正常最小化到任务栏
- 窗口应该保持最小化状态，不会自动弹出

### 4.3 测试浏览器

- Chrome (主要测试)
- Edge
- Firefox

---

## 五、风险评估

| 方案 | 风险等级 | 复杂度 | 副作用 |
|------|---------|--------|--------|
| 方案一 | 低 | 中 | 无 |
| 方案二 | 低 | 中 | 无 |
| 方案三 | 低 | 低 | 无 |
| 方案四 | 中 | 低 | 失去小熊掌游标效果 |

---

## 六、后续行动

1. **优先尝试方案一**：修改 MagneticCursor 组件，添加 visibility handling
2. **其次尝试方案二、三**：修改 SakuraRain 和 CursorSakura 组件
3. **最终方案**：如果以上都无效，使用方案四
4. **测试验证**：在多个浏览器上验证修复效果

---

## 七、相关文件列表

- [src/components/common/MagneticCursor.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/MagneticCursor.vue) - 小熊掌游标（最高优先级）
- [src/components/common/CursorSakura.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/CursorSakura.vue) - 鼠标樱花效果
- [src/components/common/SakuraRain.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/SakuraRain.vue) - 背景樱花雨
- [src/App.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/App.vue) - 应用主组件
- [src/views/TaskView.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/views/TaskView.vue) - 任务视图（含 setInterval）

---

**文档状态**: 初稿
**下一步**: 等待用户确认后实施修复方案
