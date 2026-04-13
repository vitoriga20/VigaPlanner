# VigaPlanner 浏览器窗口最小化问题分析文档

**版本**: v2.0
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
```

---

## 二、问题根因分析

### 2.1 已知事实（已确认）

经过代码审查，确认以下事实：

| 组件 | 文件位置 | 动画类型 | z-index | 运行时特性 |
|------|----------|----------|---------|------------|
| MagneticCursor | src/components/common/MagneticCursor.vue | requestAnimationFrame | 9999 | 持续运行 |
| CursorSakura | src/components/common/CursorSakura.vue | mousemove 事件 | 1001 | 持续监听 |
| SakuraRain | src/components/common/SakuraRain.vue | requestAnimationFrame | 1000 | 持续运行 |
| TaskView | src/views/TaskView.vue | setInterval | N/A | 每秒执行 |

### 2.2 可能原因分析

#### 可能性 A：动画组件阻止窗口最小化（高置信度）

**假设**：持续运行的动画组件在窗口最小化时执行了某种 DOM 操作，导致浏览器窗口被重新激活。

**验证方法**：
1. 打开 Chrome DevTools
2. 在 Console 中执行以下代码临时禁用动画：
   ```javascript
   // 禁用 MagneticCursor
   document.getElementById('magnetic-cursor')?.remove();

   // 禁用 CursorSakura
   document.querySelectorAll('.cursor-sakura-container').forEach(el => el.remove());

   // 禁用 SakuraRain
   document.querySelectorAll('.sakura-canvas').forEach(el => el.remove());
   ```
3. 尝试最小化窗口，确认问题是否消失

**置信度**：60%（缺乏直接证据）

#### 可能性 B：页面存在 JavaScript 错误或异常（低置信度）

**假设**：某些未被捕获的异常导致浏览器状态异常。

**验证方法**：
1. 打开 Chrome DevTools
2. 勾选 "Pause on caught exceptions"
3. 尝试最小化窗口

**置信度**：20%

#### 可能性 C：浏览器扩展程序干扰（中置信度）

**假设**：某些浏览器扩展程序（如 Mouseflow、FullStory 等用户行为录制工具）会干扰焦点事件。

**验证方法**：
1. 在隐身模式下打开 VigaPlanner（扩展程序默认禁用）
2. 尝试最小化窗口

**置信度**：30%

#### 可能性 D：系统级问题（极低置信度）

**假设**：操作系统或显卡驱动问题。

**验证方法**：
1. 在其他设备上复现同一问题

**置信度**：10%

### 2.3 防御性分析：为什么这是前端问题

| 排除项 | 分析结论 |
|--------|----------|
| 后端 API | 与后端无关，纯前端表现 |
| 数据库 | 与数据库无关 |
| 网络请求 | 最小化操作不涉及网络 |
| 用户数据 | 同一用户在其他网站无此问题 |

**结论**：问题极大概率在前端，且与动画/交互组件相关。

---

## 三、修改方案

### 3.1 方案设计原则（防御性编程）

```
1. 最小修改原则：只修改必要的代码
2. 可回滚原则：每次修改前保存原文件
3. 渐进式原则：逐个组件修改，逐个验证
4. 容错原则：考虑边界情况和异常场景
```

### 3.2 方案一：优化 MagneticCursor 组件（推荐优先实施）

**优先级**：P0
**风险等级**：低
**修改文件**：`src/components/common/MagneticCursor.vue`

#### 问题代码片段（原）
```typescript
const animate = () => {
  // ... 动画逻辑
  requestAnimationFrame(animate)  // 永不停止
}
```

#### 修改方案（防御性版本）
```typescript
let animationId: number | null = null
let isAnimationRunning = false
let visibilityState = document.visibilityState

const stopAnimation = () => {
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  isAnimationRunning = false
}

const startAnimation = () => {
  if (isAnimationRunning) return
  isAnimationRunning = true
  animate()
}

const animate = () => {
  if (!isAnimationRunning || !dot.value || !ring.value) return

  // ... 原有的动画逻辑 ...

  if (isAnimationRunning) {
    animationId = requestAnimationFrame(animate)
  }
}

const handleVisibilityChange = () => {
  const newVisibilityState = document.visibilityState

  if (newVisibilityState === 'hidden') {
    stopAnimation()
  } else if (newVisibilityState === 'visible') {
    startAnimation()
  }

  visibilityState = newVisibilityState
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })

  if (document.visibilityState === 'visible') {
    startAnimation()
  }
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  stopAnimation()
})
```

**防御性改进点**：
1. 使用 `isAnimationRunning` 标志防止重复启动
2. 添加 `visibilityState` 状态追踪
3. 使用 `{ passive: true }` 提升性能
4. 在 `onUnmounted` 中确保清理所有资源
5. 在 `animate` 开头添加状态检查，防止异常调用

#### 回滚方案
如果修改后出现问题，恢复原文件即可：
```bash
git checkout src/components/common/MagneticCursor.vue
```

---

### 3.3 方案二：优化 SakuraRain 组件（P1）

**优先级**：P1
**风险等级**：低
**修改文件**：`src/components/common/SakuraRain.vue`

#### 修改方案（防御性版本）
```typescript
let animationId: number | null = null
let isAnimating = false
let isPageVisible = true

const stopAnimation = () => {
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  isAnimating = false
}

const startAnimation = () => {
  if (isAnimating || !canvas.value) return
  isAnimating = true
  animate()
}

const handleVisibilityChange = () => {
  const isVisible = document.visibilityState === 'visible'

  if (isVisible !== isPageVisible) {
    isPageVisible = isVisible

    if (isPageVisible) {
      startAnimation()
    } else {
      stopAnimation()
    }
  }
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })

  const petalCount = Math.floor((canvas.value!.width * canvas.value!.height) / 150000)
  petals = Array.from({ length: petalCount }, () => createPetal(canvas.value!.width, canvas.value!.height))

  startAnimation()
})

onUnmounted(() => {
  stopAnimation()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
```

**防御性改进点**：
1. 同样的 `isAnimating` 防重复标志
2. `isPageVisible` 状态比较，避免不必要的状态切换
3. 正确的资源清理

---

### 3.4 方案三：优化 CursorSakura 组件（P2）

**优先级**：P2
**风险等级**：低
**修改文件**：`src/components/common/CursorSakura.vue`

#### 修改方案（防御性版本）
```typescript
let isPageVisible = true
let pendingTimeout: ReturnType<typeof setTimeout> | null = null

const onMouseMove = (e: MouseEvent) => {
  if (!isPageVisible || !container.value) return

  // ... 原有的樱花创建逻辑 ...

  if (pendingTimeout) {
    clearTimeout(pendingTimeout)
  }
}

const handleVisibilityChange = () => {
  isPageVisible = document.visibilityState === 'visible'
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true })
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('visibilitychange', handleVisibilityChange)

  if (pendingTimeout) {
    clearTimeout(pendingTimeout)
    pendingTimeout = null
  }
})
```

---

### 3.5 方案四：全局禁用方案（保守方案）

**优先级**：P3（仅在其他方案无效时使用）
**风险等级**：中
**修改文件**：`src/App.vue`

如果上述所有方案都无效，可以使用全局开关临时禁用所有动画组件：

```typescript
import { ref, computed, onMounted, onUnmounted } from 'vue'

const isAnimationEnabled = ref(true)

const toggleAnimation = () => {
  isAnimationEnabled.value = !isAnimationEnabled.value
}

const handleVisibilityChange = () => {
  if (document.visibilityState === 'hidden') {
    isAnimationEnabled.value = false
  } else {
    isAnimationEnabled.value = true
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
```

然后在模板中：
```html
<template>
  <div class="app-container anime-page-bg">
    <SakuraRain v-if="isAnimationEnabled" />
    <CursorSakura v-if="isAnimationEnabled" />
    <MagneticCursor v-if="isAnimationEnabled" />
    <router-view />
  </div>
</template>
```

---

## 四、验证与测试

### 4.1 验证矩阵

| 测试用例 | 前置条件 | 操作步骤 | 预期结果 | 实际结果 |
|----------|----------|----------|----------|----------|
| TC-01 | 启用所有动画 | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-02 | 禁用 MagneticCursor | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-03 | 禁用 SakuraRain | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-04 | 禁用 CursorSakura | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-05 | 禁用所有动画 | 点击最小化按钮 | 窗口正常最小化 | 待测试 |
| TC-06 | 从最小化恢复 | 窗口最小化后点击任务栏 | 窗口正常恢复，动画正常运行 | 待测试 |

### 4.2 浏览器兼容性测试

| 浏览器 | 版本 | 测试人 | 测试日期 | 结果 |
|--------|------|--------|----------|------|
| Chrome |  |  |  |  |
| Edge |  |  |  |  |
| Firefox |  |  |  |  |
| Safari |  |  |  |  |

### 4.3 边界情况测试

```
□ 最小化后立即最大化（快速切换）
□ 最小化后等待 5 分钟再恢复
□ 最小化期间切换到其他虚拟桌面
□ 连接外接显示器时的行为
□ 笔记本合盖再打开的行为
```

---

## 五、风险评估与应对

### 5.1 风险矩阵

| 风险 | 概率 | 影响 | 风险值 | 应对措施 |
|------|------|------|--------|----------|
| 修改引入新 Bug | 低 | 中 | 低 | 修改前备份，快速回滚 |
| 修复无效 | 中 | 高 | 中 | 准备方案四作为最终手段 |
| 性能下降 | 低 | 低 | 低 | 做好性能测试 |
| 跨浏览器不一致 | 中 | 中 | 中 | 多浏览器测试 |

### 5.2 回滚计划

| 步骤 | 操作 | 验证点 |
|------|------|--------|
| 1 | 备份原文件 | 确认文件存在 |
| 2 | 实施修改 | 确认代码正确 |
| 3 | 功能测试 | TC-01 通过 |
| 4 | 如有问题 | 执行 git checkout 恢复 |

### 5.3 降级策略

如果所有方案都无效：
1. 保留代码修改（作为后续调试参考）
2. 建议用户使用浏览器扩展程序（如 "Minimize Window" 快捷键）
3. 考虑是否需要向浏览器厂商报告此问题

---

## 六、实施计划

### 6.1 实施顺序

```
阶段一：快速验证（用户协助）
  ↓
阶段二：方案一修改 + TC-02 测试
  ↓
阶段三：方案二修改 + TC-03 测试
  ↓
阶段四：方案三修改 + TC-04 测试
  ↓
阶段五：验收测试
```

### 6.2 每个阶段的标准

| 阶段 | 成功标准 | 失败处理 |
|------|----------|----------|
| 阶段一 | 获取复现环境信息 | 无法复现则关闭 issue |
| 阶段二 | TC-02 通过 | 回滚，继续阶段三 |
| 阶段三 | TC-03 通过 | 回滚，继续阶段四 |
| 阶段四 | TC-04 通过 | 回滚，实施方案四 |
| 阶段五 | 所有 TC 通过 | 文档归档 |

---

## 七、相关文件列表

| 文件路径 | 优先级 | 备份建议 |
|----------|--------|----------|
| src/components/common/MagneticCursor.vue | P0 | 必须备份 |
| src/components/common/SakuraRain.vue | P1 | 必须备份 |
| src/components/common/CursorSakura.vue | P2 | 建议备份 |
| src/App.vue | P3 | 仅实施方案四时需要 |

---

## 八、附录

### 8.1 相关技术文档

- [MDN: Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- [MDN: requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame)
- [Vue.js: Composition API Lifecycle Hooks](https://vuejs.org/api/composition-api-lifecycle.html)

### 8.2 术语表

| 术语 | 定义 |
|------|------|
| visibilitychange | 页面可见性变化事件 |
| document.hidden | 表示页面是否隐藏的布尔值 |
| requestAnimationFrame | 浏览器提供的动画优化 API |

---

**文档版本历史**：

| 版本 | 日期 | 修改内容 | 作者 |
|------|------|----------|------|
| v1.0 | 2026-04-07 | 初始版本 | AI |
| v2.0 | 2026-04-07 | 防御性编程优化：增加验证方案、边界情况、回滚计划、风险矩阵 | AI |

**文档状态**: 待用户确认复现信息
**下一步**: 用户确认复现环境后，开始阶段一验证
