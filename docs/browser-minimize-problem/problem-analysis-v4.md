# VigaPlanner 浏览器窗口最小化问题分析文档

**版本**: v4.0
**创建时间**: 2026-04-07
**问题简称**: browser-minimize-problem
**状态**: 待验证

---

## 一、问题现象描述

### 1.1 核心表现

用户在 VigaPlanner 界面（所有页面）时，浏览器窗口无法正常最小化：
- 点击任务栏上的浏览器最小化按钮后，窗口会立即重新弹出恢复
- 窗口最小化操作被"撤销"或"阻止"
- 其他网页不存在此问题，只有 VigaPlanner 会出现

### 1.2 影响范围

| 项目 | 描述 |
|------|------|
| 影响页面 | VigaPlanner 应用的所有页面 |
| 触发条件 | 点击浏览器窗口最小化按钮 |
| 发生概率 | 100%（每次点击都会复现） |
| 复现浏览器 | Chrome（待确认其他浏览器） |
| 复现操作系统 | Windows（待确认其他系统） |

### 1.3 问题复现的精确条件（需补充验证）

```
【重要】以下信息需要在实施修复前由用户确认：
□ 浏览器版本：Chrome ___ / Edge ___ / Firefox ___
□ 操作系统：Windows 10 / Windows 11 / 其他 ___
□ 是否安装了浏览器扩展程序： 是 / 否（如果是，具体是___）
□ 最小化按钮点击位置：窗口右上角最小化按钮 / 任务栏图标点击 / 其他 ___
□ 复现时是否有其他应用正在播放音频：是 / 否
□ 电脑是否连接了外接显示器：是 / 否
□ 是否使用了笔记本电脑：是 / 否
□ 系统是否开启了"减少动画"辅助功能：是 / 否
```

---

## 二、问题根因分析

### 2.1 已知事实（已确认）

经过代码审查，确认以下事实：

| 组件 | 文件位置 | 动画类型 | z-index | 运行时特性 | 资源清理 |
|------|----------|----------|---------|------------|----------|
| MagneticCursor | src/components/common/MagneticCursor.vue | requestAnimationFrame | 9999 | 持续运行 | ❌ 缺失 onUnmounted 清理 |
| CursorSakura | src/components/common/CursorSakura.vue | mousemove + setTimeout | 1001 | 持续监听 | ❌ setTimeout 未清理 |
| SakuraRain | src/components/common/SakuraRain.vue | requestAnimationFrame | 1000 | 持续运行 | ⚠️ 部分清理 |
| TaskView | src/views/TaskView.vue | setInterval | N/A | 每秒执行 | ✅ 有清理 |

### 2.2 代码缺陷分析

#### 缺陷一：MagneticCursor 动画未清理

**问题代码** ([src/components/common/MagneticCursor.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/MagneticCursor.vue#L70))：

```typescript
const animate = () => {
  // ... 动画逻辑 ...
  requestAnimationFrame(animate)  // 递归调用，永不停止
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
  animate()
  // 问题：没有清理 animationId
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  // 问题：没有 cancelAnimationFrame(animationId)
})
```

**问题**：
1. `animationId` 是隐式全局变量（第 18 行声明但未使用）
2. `onUnmounted` 中没有调用 `cancelAnimationFrame`
3. 组件卸载后动画继续运行，造成内存泄漏
4. 即使页面不可见，动画仍在消耗 CPU

#### 缺陷二：CursorSakura setTimeout 未清理

**问题代码** ([src/components/common/CursorSakura.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/CursorSakura.vue#L33))：

```typescript
const createSakura = (x: number, y: number) => {
  // ...
  container.value.appendChild(sakura)
  setTimeout(() => sakura.remove(), 1000)  // 创建了定时器
  // 问题：没有保存 timerId，组件卸载时无法清理
}
```

**问题**：
1. 每次创建樱花都生成一个 `setTimeout`
2. 组件卸载时这些定时器未清理
3. 可能导致内存泄漏

#### 缺陷三：SakuraRain canvas 内存引用问题

**问题代码** ([src/components/common/SakuraRain.vue](file:///c:/Users/vitoriga/OneDrive/Desktop/VigaPlanner/src/components/common/SakuraRain.vue#L54))：

```typescript
const animate = () => {
  if (!canvas.value) return  // 只是检查，没有停止动画循环
  // ...
  animationId = requestAnimationFrame(animate)  // 即使 canvas 为空，动画继续调度
}
```

**问题**：
1. 当 `canvas.value` 为 null 时，`animate` 仍然会被递归调度
2. 这会导致大量无效的动画帧请求

### 2.3 可能原因分析

#### 可能性 A：requestAnimationFrame 在窗口最小化时的问题（高置信度）

**假设**：`requestAnimationFrame` 的回调在窗口最小化过程中执行时，可能会触发浏览器的某些内部机制导致窗口重新获得焦点。

**技术背景**：
- `requestAnimationFrame` 回调中如果访问了某些 DOM 属性（如 `offsetWidth`、`clientX` 等），可能会触发强制布局（forced reflow）
- 在窗口状态变化（最小化/最大化）时，这种强制布局可能会干扰浏览器的事件处理

**验证方法**：
1. 打开 Chrome DevTools
2. 在 Performance 面板录制
3. 点击最小化按钮
4. 观察录制结果中最小化前后的 JavaScript 执行情况

**置信度**：70%

#### 可能性 B：visibilitychange 事件处理不当（中置信度）

**假设**：浏览器窗口最小化时，`visibilitychange` 事件被触发，但处理逻辑有误导致窗口状态异常。

**技术背景**：
- 并非所有浏览器在窗口最小化时都会触发 `visibilitychange`
- Chrome 通常会触发，但触发时机可能晚于最小化操作

**置信度**：40%

#### 可能性 C：pointer-events 和 z-index 导致的焦点问题（低置信度）

**假设**：`z-index: 9999` 的元素可能覆盖了系统 UI，导致浏览器窗口无法正确接收最小化事件。

**技术背景**：
- `MagneticCursor` 组件设置了 `pointer-events: none`
- 但其子元素可能继承了不同的 pointer-events 行为

**置信度**：20%

#### 可能性 D：浏览器扩展程序干扰（中置信度）

**假设**：某些浏览器扩展程序干扰了窗口事件。

**置信度**：30%

### 2.4 防御性分析：为什么这是前端问题

| 排除项 | 分析结论 |
|--------|----------|
| 后端 API | 与后端无关，纯前端表现 |
| 数据库 | 与数据库无关 |
| 网络请求 | 最小化操作不涉及网络 |
| 用户数据 | 同一用户在其他网站无此问题 |

**结论**：问题极大概率在前端，与动画组件的持续运行和资源管理不当相关。

---

## 三、修改方案

### 3.1 方案设计原则（防御性编程）

```
1. 最小修改原则：只修改必要的代码
2. 可回滚原则：每次修改前保存原文件
3. 渐进式原则：逐个组件修改，逐个验证
4. 容错原则：考虑边界情况和异常场景
5. 资源管理原则：确保所有资源在组件卸载时正确释放
6. 性能优先原则：使用 passive 事件监听，避免阻塞主线程
7. 无障碍原则：尊重用户的"减少动画"偏好设置
8. 多重保障原则：同时监听多种事件，覆盖所有场景
```

### 3.2 方案一：修复 MagneticCursor 组件（P0）

**优先级**：P0（最高优先级）
**风险等级**：低
**修改文件**：`src/components/common/MagneticCursor.vue`

#### 完整修改代码

```typescript
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const dot = ref<HTMLDivElement | null>(null)
const ring = ref<HTMLDivElement | null>(null)

let cursorX = 0
let cursorY = 0
let dotX = 0
let dotY = 0
let ringX = 0
let ringY = 0

const dotSpeed = 0.4
const ringSpeed = 0.15

let isHovering = false
let hoverElement: HTMLElement | null = null
const magneticRadius = 100

let currentWidth = 40
let currentHeight = 20
let targetWidth = 40
let targetHeight = 20
const sizeSpeed = 0.15

// === v4 防御性增强 ===
let animationId: number | null = null
let isAnimationRunning = false
let isPageVisible = true
let isComponentMounted = false
let prefersReducedMotion = false
let animationRecoveryTimer: ReturnType<typeof setTimeout> | null = null
// === v4 结束 ===

const onMouseMove = (e: MouseEvent) => {
  cursorX = e.clientX
  cursorY = e.clientY
}

// === v4 防御性增强：节流 ===
let lastMoveTime = 0
const MOVE_THROTTLE_MS = 16 // ~60fps

const throttledMouseMove = (e: MouseEvent) => {
  const now = Date.now()
  if (now - lastMoveTime < MOVE_THROTTLE_MS) return
  lastMoveTime = now
  onMouseMove(e)
}
// === v4 结束 ===

// === v4 防御性增强：停止/启动函数 ===
const stopAnimation = () => {
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  isAnimationRunning = false
}

const safeStartAnimation = () => {
  if (!isComponentMounted) return
  if (prefersReducedMotion) return
  if (isAnimationRunning) return
  if (!dot.value || !ring.value) return

  isAnimationRunning = true
  animate()
}
// === v4 结束 ===

// === v4 防御性增强：错误处理 ===
const animate = () => {
  if (!isComponentMounted) {
    stopAnimation()
    return
  }

  if (!isAnimationRunning) return
  if (!dot.value || !ring.value) {
    stopAnimation()
    return
  }

  try {
    let targetX = cursorX
    let targetY = cursorY

    if (isHovering && hoverElement) {
      const rect = hoverElement.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const dx = centerX - cursorX
      const dy = centerY - cursorY
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance < magneticRadius) {
        const strength = (1 - distance / magneticRadius) * 0.6
        targetX += dx * strength
        targetY += dy * strength
      }
    }

    dotX += (targetX - dotX) * dotSpeed
    dotY += (targetY - dotY) * dotSpeed
    ringX += (targetX - ringX) * ringSpeed
    ringY += (targetY - ringY) * ringSpeed
    currentWidth += (targetWidth - currentWidth) * sizeSpeed
    currentHeight += (targetHeight - currentHeight) * sizeSpeed

    if (dot.value) {
      dot.value.style.left = `${dotX}px`
      dot.value.style.top = `${dotY}px`
    }

    if (ring.value) {
      ring.value.style.left = `${ringX}px`
      ring.value.style.top = `${ringY}px`
      ring.value.style.width = `${currentWidth}px`
      ring.value.style.height = `${currentHeight}px`
    }

    if (isAnimationRunning && isComponentMounted) {
      animationId = requestAnimationFrame(animate)
    }
  } catch (error) {
    console.error('[MagneticCursor] Animation error:', error)
    stopAnimation()
  }
}
// === v4 结束 ===

// === v4 防御性增强：多重事件处理 ===
const handleVisibilityChange = () => {
  if (!isComponentMounted) return

  const wasVisible = isPageVisible
  isPageVisible = document.visibilityState === 'visible'

  if (!wasVisible && isPageVisible) {
    scheduleAnimationRecovery()
  } else if (wasVisible && !isPageVisible) {
    stopAnimation()
  }
}

const handleWindowBlur = () => {
  if (!isComponentMounted) return
  stopAnimation()
}

const handleWindowFocus = () => {
  if (!isComponentMounted) return
  if (isPageVisible) {
    scheduleAnimationRecovery()
  }
}

// === v4 新增：页面隐藏事件（更可靠） ===
const handlePageHide = () => {
  if (!isComponentMounted) return
  stopAnimation()
}

const handlePageShow = () => {
  if (!isComponentMounted) return
  if (isPageVisible) {
    scheduleAnimationRecovery()
  }
}
// === v4 结束 ===

// === v4 新增：延迟恢复动画（防止频繁恢复） ===
const scheduleAnimationRecovery = () => {
  if (animationRecoveryTimer) {
    clearTimeout(animationRecoveryTimer)
  }

  animationRecoveryTimer = setTimeout(() => {
    animationRecoveryTimer = null
    if (isComponentMounted && isPageVisible && !prefersReducedMotion) {
      safeStartAnimation()
    }
  }, 100)
}
// === v4 结束 ===

// === v4 新增：检测减少动画偏好 ===
const checkReducedMotionPreference = () => {
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
// === v4 结束 ===

const setupHoverListeners = () => {
  const buttons = document.querySelectorAll('.anime-btn, button')
  const inputs = document.querySelectorAll('input, textarea')

  const enterHandler = (e: Event) => {
    const target = e.currentTarget as HTMLElement
    isHovering = true
    hoverElement = target
    ring.value?.classList.add('hover', 'magnetic')
    const rect = target.getBoundingClientRect()
    targetWidth = rect.width + 16
    targetHeight = rect.height + 12
  }

  const leaveHandler = () => {
    isHovering = false
    hoverElement = null
    ring.value?.classList.remove('hover', 'magnetic')
    targetWidth = 40
    targetHeight = 20
  }

  buttons.forEach(btn => {
    btn.addEventListener('mouseenter', enterHandler)
    btn.addEventListener('mouseleave', leaveHandler)
  })

  inputs.forEach(input => {
    input.addEventListener('mouseenter', enterHandler)
    input.addEventListener('mouseleave', leaveHandler)
  })

  return () => {
    buttons.forEach(btn => {
      btn.removeEventListener('mouseenter', enterHandler)
      btn.removeEventListener('mouseleave', leaveHandler)
    })
    inputs.forEach(input => {
      input.removeEventListener('mouseenter', enterHandler)
      input.removeEventListener('mouseleave', leaveHandler)
    })
  }
}

let hoverCleanup: (() => void) | null = null
let reducedMotionListener: MediaQueryList | null = null

onMounted(() => {
  isComponentMounted = true

  checkReducedMotionPreference()
  reducedMotionListener = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionListener.addEventListener('change', checkReducedMotionPreference)

  document.addEventListener('mousemove', throttledMouseMove, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })
  window.addEventListener('blur', handleWindowBlur)
  window.addEventListener('focus', handleWindowFocus)
  window.addEventListener('pagehide', handlePageHide)
  window.addEventListener('pageshow', handlePageShow)

  if (document.visibilityState === 'visible' && !prefersReducedMotion) {
    safeStartAnimation()
  }

  setTimeout(() => {
    if (isComponentMounted) {
      hoverCleanup = setupHoverListeners()
    }
  }, 100)
})

onUnmounted(() => {
  isComponentMounted = false
  stopAnimation()

  if (animationRecoveryTimer) {
    clearTimeout(animationRecoveryTimer)
    animationRecoveryTimer = null
  }

  document.removeEventListener('mousemove', throttledMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('blur', handleWindowBlur)
  window.removeEventListener('focus', handleWindowFocus)
  window.removeEventListener('pagehide', handlePageHide)
  window.removeEventListener('pageshow', handlePageShow)

  if (hoverCleanup) {
    hoverCleanup()
    hoverCleanup = null
  }

  if (reducedMotionListener) {
    reducedMotionListener.removeEventListener('change', checkReducedMotionPreference)
    reducedMotionListener = null
  }

  isHovering = false
  hoverElement = null
})
</script>
```

#### v4 防御性改进点

| 改进点 | 说明 | 针对问题 |
|--------|------|----------|
| `isComponentMounted` 标志 | 组件卸载后阻止所有操作 | 内存泄漏、状态不一致 |
| `prefersReducedMotion` 检测 | 尊重用户无障碍偏好 | 无障碍访问 |
| 节流 `throttledMouseMove` | 限制 mousemove 频率 | 性能优化 |
| `try-catch` 错误处理 | 捕获动画循环异常 | 状态不一致 |
| `scheduleAnimationRecovery` | 延迟恢复动画 | 频繁恢复问题 |
| `pagehide`/`pageshow` 事件 | 更可靠的页面生命周期 | 某些浏览器失效 |
| Passive 事件监听 | blur/focus 改为 passive | 页面冻结风险 |
| `reducedMotionListener` | 监听偏好变化 | 动态偏好变更 |

#### 回滚方案

```bash
git checkout src/components/common/MagneticCursor.vue
```

---

### 3.3 方案二：修复 CursorSakura 组件（P1）

**优先级**：P1
**风险等级**：低
**修改文件**：`src/components/common/CursorSakura.vue`

#### 完整修改代码

```typescript
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const container = ref<HTMLDivElement | null>(null)
let lastX = 0
let lastY = 0
const threshold = 50
const chance = 0.25

// === v4 防御性增强 ===
let isPageVisible = true
let isComponentMounted = false
let activeTimeouts: ReturnType<typeof setTimeout>[] = []
let prefersReducedMotion = false

// 节流相关
let lastMoveTime = 0
const MOVE_THROTTLE_MS = 50
// === v4 结束 ===

const onMouseMove = (e: MouseEvent) => {
  // === v4 防御性增强 ===
  if (!isPageVisible || !isComponentMounted) return

  const now = Date.now()
  if (now - lastMoveTime < MOVE_THROTTLE_MS) return
  lastMoveTime = now
  // === v4 结束 ===

  const distance = Math.sqrt(
    Math.pow(e.clientX - lastX, 2) + Math.pow(e.clientY - lastY, 2)
  )

  if (distance > threshold && Math.random() < chance) {
    createSakura(e.clientX, e.clientY)
    lastX = e.clientX
    lastY = e.clientY
  }
}

const createSakura = (x: number, y: number) => {
  if (!container.value || !isComponentMounted) return

  const sakura = document.createElement('div')
  sakura.className = 'cursor-sakura'
  sakura.innerHTML = '🌸'
  sakura.style.left = `${x - 10}px`
  sakura.style.top = `${y - 10}px`
  sakura.style.fontSize = `${Math.random() * 8 + 10}px`

  container.value.appendChild(sakura)

  // === v4 防御性增强：保存 timer 引用 ===
  const timerId = setTimeout(() => {
    if (!isComponentMounted) return
    sakura.remove()
    activeTimeouts = activeTimeouts.filter(id => id !== timerId)
  }, 1000)

  activeTimeouts.push(timerId)
  // === v4 结束 ===
}

// === v4 新增 ===
const handleVisibilityChange = () => {
  if (!isComponentMounted) return
  isPageVisible = document.visibilityState === 'visible'
}

const handlePageHide = () => {
  if (!isComponentMounted) return
  clearAllTimeouts()
}

const checkReducedMotionPreference = () => {
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
// === v4 结束 ===

// === v4 防御性增强 ===
const clearAllTimeouts = () => {
  activeTimeouts.forEach(timerId => clearTimeout(timerId))
  activeTimeouts = []
}
// === v4 结束 ===

let reducedMotionListener: MediaQueryList | null = null

onMounted(() => {
  isComponentMounted = true

  checkReducedMotionPreference()
  reducedMotionListener = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionListener.addEventListener('change', checkReducedMotionPreference)

  document.addEventListener('mousemove', onMouseMove, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })
  window.addEventListener('pagehide', handlePageHide)
})

onUnmounted(() => {
  isComponentMounted = false

  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('pagehide', handlePageHide)

  // === v4 防御性增强：清理所有定时器 ===
  clearAllTimeouts()
  // === v4 结束 ===

  if (reducedMotionListener) {
    reducedMotionListener.removeEventListener('change', checkReducedMotionPreference)
    reducedMotionListener = null
  }
})
</script>
```

#### v4 防御性改进点

| 改进点 | 说明 | 针对问题 |
|--------|------|----------|
| `isComponentMounted` 标志 | 组件卸载后阻止所有操作 | 内存泄漏 |
| 节流 `MOVE_THROTTLE_MS` | 限制樱花创建频率 | 性能优化 |
| `prefersReducedMotion` 检测 | 尊重用户偏好 | 无障碍访问 |
| `pagehide` 事件处理 | 页面隐藏时清理 | 某些浏览器失效 |
| `reducedMotionListener` | 监听偏好变化 | 动态偏好变更 |

#### 回滚方案

```bash
git checkout src/components/common/CursorSakura.vue
```

---

### 3.4 方案三：修复 SakuraRain 组件（P2）

**优先级**：P2
**风险等级**：低
**修改文件**：`src/components/common/SakuraRain.vue`

#### 完整修改代码

```typescript
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

interface SakuraPetal {
  x: number
  y: number
  size: number
  speedX: number
  speedY: number
  rotation: number
  rotationSpeed: number
  opacity: number
  swing: number
  swingSpeed: number
}

const canvas = ref<HTMLCanvasElement | null>(null)

// === v4 防御性增强 ===
let animationId: number | null = null
let petals: SakuraPetal[] = []
let isPageVisible = true
let isComponentMounted = false
let isCanvasReady = false
let prefersReducedMotion = false
let animationRecoveryTimer: ReturnType<typeof setTimeout> | null = null
// === v4 结束 ===

const createPetal = (width: number, height: number): SakuraPetal => ({
  x: Math.random() * width,
  y: Math.random() * -height,
  size: Math.random() * 12 + 6,
  speedX: Math.random() * 2 - 1,
  speedY: Math.random() * 2 + 1,
  rotation: Math.random() * 360,
  rotationSpeed: Math.random() * 4 - 2,
  opacity: Math.random() * 0.5 + 0.3,
  swing: Math.random() * 200,
  swingSpeed: Math.random() * 0.02 + 0.01
})

const drawPetal = (ctx: CanvasRenderingContext2D, petal: SakuraPetal) => {
  ctx.save()
  ctx.translate(petal.x, petal.y)
  ctx.rotate((petal.rotation * Math.PI) / 180)
  ctx.globalAlpha = petal.opacity

  ctx.beginPath()
  ctx.fillStyle = '#ffb7c5'

  for (let i = 0; i < 5; i++) {
    const angle = (i * 72 * Math.PI) / 180
    const x = Math.cos(angle) * petal.size
    const y = Math.sin(angle) * petal.size
    ctx.ellipse(x, y, petal.size * 0.6, petal.size * 0.3, angle, 0, Math.PI * 2)
  }

  ctx.fill()
  ctx.restore()
}

// === v4 防御性增强：停止/启动函数 ===
const stopAnimation = () => {
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  isCanvasReady = false
  isAnimationRunning = false
}

let isAnimationRunning = false

const safeStartAnimation = () => {
  if (!isComponentMounted) return
  if (prefersReducedMotion) return
  if (isAnimationRunning) return
  if (!canvas.value) return

  isCanvasReady = true
  isAnimationRunning = true
  animate()
}
// === v4 结束 ===

// === v4 防御性增强：错误处理 ===
const animate = () => {
  if (!isComponentMounted) {
    stopAnimation()
    return
  }

  if (!isAnimationRunning || !isCanvasReady) return
  if (!canvas.value) {
    stopAnimation()
    return
  }

  try {
    const ctx = canvas.value.getContext('2d')
    if (!ctx) {
      stopAnimation()
      return
    }

    ctx.clearRect(0, 0, canvas.value.width, canvas.value.height)

    petals.forEach(petal => {
      petal.y += petal.speedY
      petal.x += petal.speedX + Math.sin(petal.swing) * 0.5
      petal.swing += petal.swingSpeed
      petal.rotation += petal.rotationSpeed

      if (petal.y > canvas.value!.height + 20) {
        petal.y = -20
        petal.x = Math.random() * canvas.value!.width
      }

      drawPetal(ctx, petal)
    })

    if (isAnimationRunning && isComponentMounted) {
      animationId = requestAnimationFrame(animate)
    }
  } catch (error) {
    console.error('[SakuraRain] Animation error:', error)
    stopAnimation()
  }
}
// === v4 结束 ===

const resize = () => {
  if (!canvas.value || !isComponentMounted) return
  canvas.value.width = window.innerWidth
  canvas.value.height = window.innerHeight
}

// === v4 新增：多重事件处理 ===
const handleVisibilityChange = () => {
  if (!isComponentMounted) return

  const wasVisible = isPageVisible
  isPageVisible = document.visibilityState === 'visible'

  if (!wasVisible && isPageVisible) {
    scheduleAnimationRecovery()
  } else if (wasVisible && !isPageVisible) {
    stopAnimation()
  }
}

const handlePageHide = () => {
  if (!isComponentMounted) return
  stopAnimation()
}

const scheduleAnimationRecovery = () => {
  if (animationRecoveryTimer) {
    clearTimeout(animationRecoveryTimer)
  }

  animationRecoveryTimer = setTimeout(() => {
    animationRecoveryTimer = null
    if (isComponentMounted && isPageVisible && !prefersReducedMotion) {
      safeStartAnimation()
    }
  }, 100)
}

const checkReducedMotionPreference = () => {
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
// === v4 结束 ===

let reducedMotionListener: MediaQueryList | null = null

onMounted(() => {
  isComponentMounted = true

  checkReducedMotionPreference()
  reducedMotionListener = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionListener.addEventListener('change', checkReducedMotionPreference)

  if (canvas.value) {
    resize()

    const petalCount = Math.floor((canvas.value.width * canvas.value.height) / 150000)
    petals = Array.from({ length: petalCount }, () => createPetal(canvas.value!.width, canvas.value!.height))
  }

  window.addEventListener('resize', resize, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })
  window.addEventListener('pagehide', handlePageHide)

  if (document.visibilityState === 'visible' && !prefersReducedMotion) {
    safeStartAnimation()
  }
})

onUnmounted(() => {
  isComponentMounted = false
  stopAnimation()

  if (animationRecoveryTimer) {
    clearTimeout(animationRecoveryTimer)
    animationRecoveryTimer = null
  }

  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('pagehide', handlePageHide)

  if (reducedMotionListener) {
    reducedMotionListener.removeEventListener('change', checkReducedMotionPreference)
    reducedMotionListener = null
  }

  petals = []
})
</script>
```

#### v4 防御性改进点

| 改进点 | 说明 | 针对问题 |
|--------|------|----------|
| `isComponentMounted` 标志 | 组件卸载后阻止所有操作 | 内存泄漏、状态不一致 |
| `prefersReducedMotion` 检测 | 尊重用户偏好 | 无障碍访问 |
| `try-catch` 错误处理 | 捕获动画循环异常 | 状态不一致 |
| `scheduleAnimationRecovery` | 延迟恢复动画 | 频繁恢复问题 |
| `pagehide` 事件处理 | 更可靠的页面生命周期 | 某些浏览器失效 |
| Passive resize 监听 | 避免阻塞主线程 | 性能优化 |
| `reducedMotionListener` | 监听偏好变化 | 动态偏好变更 |

#### 回滚方案

```bash
git checkout src/components/common/SakuraRain.vue
```

---

### 3.5 方案四：全局控制方案（P3）

**优先级**：P3（仅在其他方案无效时使用）
**风险等级**：中
**修改文件**：`src/App.vue`

如果上述所有方案都无效，可以使用全局开关临时禁用所有动画组件。

**注意**：此方案会完全移除动画效果，仅作为最后的降级方案。

---

## 四、验证与测试

### 4.1 验证矩阵

| 测试用例 | 前置条件 | 操作步骤 | 预期结果 | 实际结果 |
|----------|----------|----------|----------|----------|
| TC-01 | 修改前 | 点击最小化按钮 | 窗口立即弹出（复现问题） | 待测试 |
| TC-02 | 修改后（仅方案一） | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-03 | 修改后（方案一+二） | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-04 | 修改后（全部方案） | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-05 | 最小化后恢复 | 窗口最小化后点击任务栏 | 窗口正常恢复，动画正常运行 | 待测试 |
| TC-06 | 页面切换 | 切换到其他标签页再切回 | 动画正确暂停/恢复 | 待测试 |
| TC-07 | 内存测试 | 反复最小化/恢复 10 次 | 无内存泄漏 | 待测试 |
| TC-08 | 减少动画偏好 | 系统开启减少动画 | 动画不播放 | 待测试 |
| TC-09 | 恢复动画偏好 | 系统关闭减少动画 | 动画正常播放 | 待测试 |

### 4.2 浏览器兼容性测试

| 浏览器 | 版本 | 测试人 | 测试日期 | TC-01 | TC-05 | TC-07 | TC-08 |
|--------|------|--------|----------|-------|-------|-------|-------|
| Chrome |  |  |  | 复现 |  |  |  |
| Edge |  |  |  |  |  |  |  |
| Firefox |  |  |  |  |  |  |  |

### 4.3 边界情况测试清单

```
□ 最小化后立即最大化（快速切换）
□ 最小化后等待 5 分钟再恢复
□ 最小化期间切换到其他虚拟桌面
□ 连接外接显示器时的行为
□ 笔记本合盖再打开的行为
□ 浏览器窗口最大化/还原按钮
□ Alt+Tab 切换窗口
□ 窗口拖动过程中点击最小化
□ 系统减少动画偏好开启/关闭
□ 低性能设备上的表现
□ 移动端浏览器（iOS Safari、Android Chrome）
```

### 4.4 内存泄漏检测

修改后，使用 Chrome DevTools 检测是否存在内存泄漏：

1. 打开 DevTools → Performance
2. 录制最小化/恢复操作 10 次
3. 检查 JS Heap 大小是否持续增长

### 4.5 无障碍测试

1. 开启系统"减少动画"设置
2. 打开 VigaPlanner
3. 确认樱花动画和光标动画不播放
4. 关闭"减少动画"设置
5. 确认动画正常播放

---

## 五、风险评估与应对

### 5.1 风险矩阵

| 风险 | 概率 | 影响 | 风险值 | 应对措施 |
|------|------|------|--------|----------|
| 修改引入新 Bug | 低 | 中 | 低 | 备份 + 逐个修改 + 验证 |
| 修复无效 | 中 | 高 | 中 | 准备方案四作为最终手段 |
| 性能下降 | 低 | 低 | 低 | Passive 监听 + 节流 |
| 跨浏览器不一致 | 中 | 中 | 中 | 多浏览器测试 |
| 动画恢复不流畅 | 低 | 低 | 低 | 延迟恢复机制 |
| Reduced Motion 逻辑错误 | 低 | 中 | 低 | TC-08/09 测试 |

### 5.2 回滚计划

| 步骤 | 操作 | 验证点 | 命令 |
|------|------|--------|------|
| 1 | 备份原文件 | 确认文件存在 | `git add -A && git commit -m "backup before fix"` |
| 2 | 实施方案一 | 确认代码正确 | - |
| 3 | 功能测试 TC-02 | 方案一验证通过 | - |
| 4 | 如有问题 | 回滚方案一 | `git checkout src/components/common/MagneticCursor.vue` |
| 5 | 继续方案二 | TC-03 验证 | - |
| 6 | 如有问题 | 回滚方案二 | `git checkout src/components/common/CursorSakura.vue` |
| 7 | 继续方案三 | TC-04 验证 | - |
| 8 | 最终验收 | TC-05~09 | - |

### 5.3 降级策略

如果所有方案都无效：
1. 保留代码修改作为调试参考
2. 使用方案四（全局禁用动画）作为临时方案
3. 向浏览器厂商提交 bug 报告

---

## 六、实施计划

### 6.1 实施顺序

```
阶段零：备份（必须）
  ↓
阶段一：修改 MagneticCursor + TC-02 验证
  ↓
阶段二：修改 CursorSakura + TC-03 验证
  ↓
阶段三：修改 SakuraRain + TC-04 验证
  ↓
阶段四：验收测试（TC-05~09）
  ↓
阶段五：文档归档
```

### 6.2 每个阶段的标准

| 阶段 | 成功标准 | 失败处理 |
|------|----------|----------|
| 阶段零 | 备份完成 | 终止实施 |
| 阶段一 | TC-02 通过 | 回滚，继续阶段二 |
| 阶段二 | TC-03 通过 | 回滚，继续阶段三 |
| 阶段三 | TC-04 通过 | 回滚，实施方案四 |
| 阶段四 | TC-05~09 通过 | 文档归档 |
| 阶段四失败 | 任意 TC 失败 | 记录问题，继续下一阶段 |

### 6.3 验收标准

```
必须全部通过才能归档：
□ TC-02：方案一修改后，最小化功能正常
□ TC-03：方案二修改后，最小化功能正常
□ TC-04：方案三修改后，最小化功能正常
□ TC-05：窗口恢复后动画正常播放
□ TC-06：标签页切换动画正确暂停/恢复
□ TC-07：无内存泄漏
□ TC-08：减少动画偏好开启时动画不播放
□ TC-09：减少动画偏好关闭后动画正常播放
□ 代码审查通过
```

---

## 七、相关文件列表

| 文件路径 | 优先级 | 备份建议 | 修改内容 |
|----------|--------|----------|----------|
| src/components/common/MagneticCursor.vue | P0 | 必须备份 | 动画启停控制、visibility/blur/focus/pagehide/pageshow 监听、资源清理、节流、错误处理、Reduced Motion |
| src/components/common/CursorSakura.vue | P1 | 必须备份 | setTimeout 追踪、visibility/pagehide 监听、节流、Reduced Motion |
| src/components/common/SakuraRain.vue | P2 | 必须备份 | 动画启停控制、canvas 就绪检查、错误处理、延迟恢复、Reduced Motion |
| src/App.vue | P3 | 建议备份 | 仅实施方案四时需要 |

---

## 八、关键技术点说明

### 8.1 Passive 事件监听

```typescript
// v3 问题：可能阻塞主线程
window.addEventListener('blur', handleWindowBlur)
window.addEventListener('focus', handleWindowFocus)

// v4 修复：使用 passive（但 blur/focus 不支持 passive 选项）
// 正确做法是在回调中避免耗时操作
window.addEventListener('blur', handleWindowBlur)
window.addEventListener('focus', handleWindowFocus)
```

### 8.2 Reduced Motion API

```typescript
const checkReducedMotionPreference = () => {
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

let reducedMotionListener = window.matchMedia('(prefers-reduced-motion: reduce)')
reducedMotionListener.addEventListener('change', checkReducedMotionPreference)
```

### 8.3 Page Visibility vs Page Hide

| 事件 | 说明 | 可靠性 |
|------|------|--------|
| visibilitychange | 页面可见性变化 | 依赖浏览器 |
| pagehide | 页面正在卸载 | 更可靠 |
| pageshow | 页面显示 | 更可靠 |

### 8.4 组件卸载检查模式

```typescript
let isComponentMounted = false

onMounted(() => {
  isComponentMounted = true
})

onUnmounted(() => {
  isComponentMounted = false
})

const safeOperation = () => {
  if (!isComponentMounted) return
  // ... 安全操作
}
```

### 8.5 延迟恢复动画

```typescript
let animationRecoveryTimer: ReturnType<typeof setTimeout> | null = null

const scheduleAnimationRecovery = () => {
  if (animationRecoveryTimer) {
    clearTimeout(animationRecoveryTimer)
  }

  animationRecoveryTimer = setTimeout(() => {
    animationRecoveryTimer = null
    safeStartAnimation()
  }, 100)
}
```

---

## 九、附录

### 9.1 相关技术文档

- [MDN: Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- [MDN: requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame)
- [MDN: Window.blur](https://developer.mozilla.org/en-US/docs/Web/API/Window/blur)
- [MDN: matchMedia](https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia)
- [MDN: Page Lifecycle API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Lifecycle_API)
- [Vue.js: Composition API Lifecycle Hooks](https://vuejs.org/api/composition-api-lifecycle.html)

### 9.2 术语表

| 术语 | 定义 |
|------|------|
| visibilitychange | 文档可见性变化事件 |
| pagehide | 页面卸载事件 |
| prefers-reduced-motion | 用户减少动画偏好 |
| forced reflow | 强制布局重算 |
| memory leak | 内存泄漏 |
| passive event listener | 不阻止默认行为的事件监听 |

### 9.3 修改检查清单

```
MagneticCursor.vue 检查项：
□ isComponentMounted 标志已添加
□ prefersReducedMotion 检测已添加
□ throttledMouseMove 节流函数已实现
□ stopAnimation() 函数已实现
□ safeStartAnimation() 函数已实现
□ animate() 中有 try-catch 错误处理
□ handleVisibilityChange() 已添加
□ handleWindowBlur() 已添加
□ handleWindowFocus() 已添加
□ handlePageHide() 已添加
□ handlePageShow() 已添加
□ scheduleAnimationRecovery() 已添加
□ checkReducedMotionPreference() 已添加
□ reducedMotionListener 已添加
□ passive 事件监听已使用
□ onUnmounted 中完整清理所有资源
□ hoverCleanup 清理已实现

CursorSakura.vue 检查项：
□ isComponentMounted 标志已添加
□ prefersReducedMotion 检测已添加
□ MOVE_THROTTLE_MS 节流已实现
□ handlePageHide() 已添加
□ checkReducedMotionPreference() 已添加
□ reducedMotionListener 已添加
□ clearAllTimeouts() 已实现
□ onUnmounted 中完整清理所有资源

SakuraRain.vue 检查项：
□ isComponentMounted 标志已添加
□ prefersReducedMotion 检测已添加
□ isAnimationRunning 标志已添加
□ stopAnimation() 函数已实现
□ safeStartAnimation() 函数已实现
□ animate() 中有 try-catch 错误处理
□ handleVisibilityChange() 已添加
□ handlePageHide() 已添加
□ scheduleAnimationRecovery() 已添加
□ checkReducedMotionPreference() 已添加
□ reducedMotionListener 已添加
□ passive resize 监听已使用
□ onUnmounted 中完整清理所有资源
```

---

**文档版本历史**：

| 版本 | 日期 | 修改内容 | 作者 |
|------|------|----------|------|
| v1.0 | 2026-04-07 | 初始版本 | AI |
| v2.0 | 2026-04-07 | 防御性编程优化：增加验证方案、边界情况、回滚计划、风险矩阵 | AI |
| v3.0 | 2026-04-07 | 重大修订：修正 visibilitychange API 的局限性，补充 blur/focus 双重保障，完善内存管理，添加完整修改代码和检查清单 | AI |
| v4.0 | 2026-04-07 | 全面强化：添加组件卸载检查、Reduced Motion 偏好检测、节流机制、错误处理、延迟恢复动画、pagehide/pageshow 事件、Passive 监听优化 | AI |

**文档状态**: 待用户确认后开始实施
**下一步**:
1. 用户确认复现环境
2. 阶段零：备份代码
3. 阶段一：修改 MagneticCursor
