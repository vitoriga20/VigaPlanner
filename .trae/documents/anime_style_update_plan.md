# 二次元风格界面更新计划

**创建日期**: 2026-04-01  
**目标文件**: `frontend/japanese-demo.html`  
**背景图片**: `frontend/src/ANIME-PICTURES.NET_-_911903-1500x2122-vocaloid-hatsune+miku-40hara-single-long+hair-tall+image.jpg`

---

## 一、需求分析

### 1.1 用户需求清单

| 序号 | 需求 | 技术实现 |
|------|------|----------|
| 1 | 图片背景，上清晰下渐变模糊 | CSS `mask-image` + `linear-gradient` |
| 2 | 功能框分离，圆角边框 | CSS `margin` + `border-radius` |
| 3 | 功能框半透明融入背景 | CSS `backdrop-filter: blur()` + `rgba()` |
| 4 | 樱花落下效果 | JavaScript Canvas 动画 |
| 5 | 鼠标樱花追随 | JavaScript 鼠标事件 + 动态元素 |
| 6 | 磁性光标效果 | JavaScript 鼠标追踪 + 弹性动画 |

### 1.2 现有组件分析

当前文件 `japanese-demo.html` 包含：
- 日系配色系统（樱花粉、抹茶绿、靛蓝、麻灰）
- 任务卡片组件
- 时间日志组件
- 统计卡片组件
- 个人中心组件
- 按钮和输入框样式

---

## 二、实施步骤

### 步骤 1: 背景图片渐变模糊效果

**目标**: 使用初音未来图片作为背景，顶部清晰，底部渐变模糊

**实现方案**:
```css
.jp-page-bg {
  min-height: 100vh;
  background: url('src/ANIME-PICTURES.NET_-_911903-1500x2122-vocaloid-hatsune+miku-40hara-single-long+hair-tall+image.jpg');
  background-size: cover;
  background-position: center top;
  background-attachment: fixed;
  position: relative;
}

.jp-page-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    transparent 30%,
    rgba(255, 255, 255, 0.3) 60%,
    rgba(255, 255, 255, 0.7) 100%
  );
  backdrop-filter: blur(0px);
  -webkit-backdrop-filter: blur(0px);
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 1) 30%,
    rgba(0, 0, 0, 0.5) 60%,
    rgba(0, 0, 0, 0.1) 100%
  );
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 1) 30%,
    rgba(0, 0, 0, 0.5) 60%,
    rgba(0, 0, 0, 0.1) 100%
  );
  pointer-events: none;
}
```

**修改位置**: CSS 第 65-86 行 `.jp-page-bg` 相关样式

---

### 步骤 2: 功能框分离与圆角优化

**目标**: 功能框之间增加间距，统一圆角样式

**实现方案**:

2.1 增加卡片间距：
```css
.section {
  margin-bottom: 40px;  /* 从 32px 增加到 40px */
}

.jp-task-card {
  margin-bottom: 16px;  /* 从 12px 增加到 16px */
  border-radius: 20px;  /* 从 16px 增加到 20px */
}

.jp-log-item {
  margin-bottom: 16px;  /* 从 12px 增加到 16px */
  border-radius: 20px;
}

.jp-stats-card {
  border-radius: 24px;  /* 从 20px 增加到 24px */
}

.jp-profile-card {
  border-radius: 28px;  /* 从 24px 增加到 28px */
}
```

2.2 添加卡片边框发光效果：
```css
.jp-task-card,
.jp-log-item,
.jp-stats-card,
.jp-profile-card {
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow: 
    0 4px 24px rgba(0, 0, 0, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.5);
}
```

---

### 步骤 3: 功能框半透明玻璃效果

**目标**: 所有功能框实现毛玻璃效果，融入背景

**实现方案**:
```css
.jp-task-card,
.jp-log-item,
.jp-stats-card,
.jp-profile-card {
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(12px) saturate(180%);
  -webkit-backdrop-filter: blur(12px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

/* 深色区域增强 */
.profile-stats,
.action-item {
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
```

**修改位置**: 
- `.jp-task-card`: 第 213-232 行
- `.jp-log-item`: 第 416-436 行
- `.jp-stats-card`: 第 556-573 行
- `.jp-profile-card`: 第 716-728 行

---

### 步骤 4: 樱花飘落动画

**目标**: 全屏樱花飘落效果

**实现方案**:

4.1 创建 Canvas 容器：
```html
<canvas id="sakura-canvas"></canvas>
```

4.2 CSS 样式：
```css
#sakura-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1000;
}
```

4.3 JavaScript 实现：
```javascript
class SakuraPetal {
  constructor(canvas) {
    this.canvas = canvas;
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * -canvas.height;
    this.size = Math.random() * 12 + 6;
    this.speedX = Math.random() * 2 - 1;
    this.speedY = Math.random() * 2 + 1;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 4 - 2;
    this.opacity = Math.random() * 0.5 + 0.3;
    this.swing = Math.random() * 200;
    this.swingSpeed = Math.random() * 0.02 + 0.01;
  }

  update() {
    this.y += this.speedY;
    this.x += this.speedX + Math.sin(this.swing) * 0.5;
    this.swing += this.swingSpeed;
    this.rotation += this.rotationSpeed;

    if (this.y > this.canvas.height + 20) {
      this.y = -20;
      this.x = Math.random() * this.canvas.width;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.globalAlpha = this.opacity;

    // 绘制樱花花瓣形状
    ctx.beginPath();
    ctx.fillStyle = '#ffb7c5';
    
    // 花瓣形状
    for (let i = 0; i < 5; i++) {
      const angle = (i * 72 * Math.PI) / 180;
      const x = Math.cos(angle) * this.size;
      const y = Math.sin(angle) * this.size;
      
      ctx.ellipse(x, y, this.size * 0.6, this.size * 0.3, angle, 0, Math.PI * 2);
    }
    
    ctx.fill();
    ctx.restore();
  }
}

class SakuraRain {
  constructor() {
    this.canvas = document.getElementById('sakura-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.petals = [];
    this.resize();
    this.init();
    this.animate();
    
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  init() {
    const petalCount = Math.floor((this.canvas.width * this.canvas.height) / 15000);
    for (let i = 0; i < petalCount; i++) {
      this.petals.push(new SakuraPetal(this.canvas));
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.petals.forEach(petal => {
      petal.update();
      petal.draw(this.ctx);
    });
    
    requestAnimationFrame(() => this.animate());
  }
}
```

---

### 步骤 5: 鼠标樱花追随效果

**目标**: 鼠标移动时产生樱花拖尾效果

**实现方案**:

5.1 创建樱花追随容器：
```html
<div id="cursor-sakura-container"></div>
```

5.2 CSS 样式：
```css
#cursor-sakura-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1001;
  overflow: hidden;
}

.cursor-sakura {
  position: absolute;
  width: 20px;
  height: 20px;
  pointer-events: none;
  animation: sakura-fade 1s ease-out forwards;
}

@keyframes sakura-fade {
  0% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
  100% {
    opacity: 0;
    transform: scale(0.3) rotate(180deg) translateY(50px);
  }
}
```

5.3 JavaScript 实现：
```javascript
class CursorSakura {
  constructor() {
    this.container = document.getElementById('cursor-sakura-container');
    this.lastX = 0;
    this.lastY = 0;
    this.threshold = 15;
    
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
  }

  onMouseMove(e) {
    const distance = Math.sqrt(
      Math.pow(e.clientX - this.lastX, 2) + 
      Math.pow(e.clientY - this.lastY, 2)
    );
    
    if (distance > this.threshold) {
      this.createSakura(e.clientX, e.clientY);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
  }

  createSakura(x, y) {
    const sakura = document.createElement('div');
    sakura.className = 'cursor-sakura';
    sakura.innerHTML = '🌸';
    sakura.style.left = `${x - 10}px`;
    sakura.style.top = `${y - 10}px`;
    sakura.style.fontSize = `${Math.random() * 10 + 12}px`;
    
    this.container.appendChild(sakura);
    
    setTimeout(() => {
      sakura.remove();
    }, 1000);
  }
}
```

---

### 步骤 6: 磁性光标效果

**目标**: 鼠标移动时带有磁性吸附感的视觉效果

**实现方案**:

6.1 创建磁性光标元素：
```html
<div id="magnetic-cursor">
  <div class="cursor-dot"></div>
  <div class="cursor-ring"></div>
</div>
```

6.2 CSS 样式：
```css
#magnetic-cursor {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
  mix-blend-mode: difference;
}

.cursor-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  background: #ff6b9d;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: transform 0.1s ease;
}

.cursor-ring {
  position: absolute;
  width: 40px;
  height: 40px;
  border: 2px solid rgba(255, 107, 157, 0.5);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: 
    width 0.3s ease,
    height 0.3s ease,
    border-color 0.3s ease;
}

.cursor-ring.hover {
  width: 60px;
  height: 60px;
  border-color: rgba(255, 107, 157, 0.8);
}

/* 隐藏默认光标 */
body {
  cursor: none;
}

.jp-btn,
.jp-task-card,
.jp-log-item,
.action-item,
input {
  cursor: none;
}
```

6.3 JavaScript 实现：
```javascript
class MagneticCursor {
  constructor() {
    this.cursor = document.getElementById('magnetic-cursor');
    this.dot = this.cursor.querySelector('.cursor-dot');
    this.ring = this.cursor.querySelector('.cursor-ring');
    
    this.cursorX = 0;
    this.cursorY = 0;
    this.dotX = 0;
    this.dotY = 0;
    this.ringX = 0;
    this.ringY = 0;
    
    this.dotSpeed = 0.2;
    this.ringSpeed = 0.1;
    
    this.init();
    this.animate();
  }

  init() {
    document.addEventListener('mousemove', (e) => {
      this.cursorX = e.clientX;
      this.cursorY = e.clientY;
    });

    // 悬停效果
    const hoverElements = document.querySelectorAll(
      '.jp-btn, .jp-task-card, .jp-log-item, .action-item, input, .achievement-badge'
    );
    
    hoverElements.forEach(el => {
      el.addEventListener('mouseenter', () => {
        this.ring.classList.add('hover');
      });
      
      el.addEventListener('mouseleave', () => {
        this.ring.classList.remove('hover');
      });
    });
  }

  animate() {
    // 弹性跟随效果
    this.dotX += (this.cursorX - this.dotX) * this.dotSpeed;
    this.dotY += (this.cursorY - this.dotY) * this.dotSpeed;
    
    this.ringX += (this.cursorX - this.ringX) * this.ringSpeed;
    this.ringY += (this.cursorY - this.ringY) * this.ringSpeed;
    
    this.dot.style.left = `${this.dotX}px`;
    this.dot.style.top = `${this.dotY}px`;
    
    this.ring.style.left = `${this.ringX}px`;
    this.ring.style.top = `${this.ringY}px`;
    
    requestAnimationFrame(() => this.animate());
  }
}
```

---

## 三、文件修改清单

### 3.1 需要修改的文件

| 文件 | 修改内容 |
|------|----------|
| `frontend/japanese-demo.html` | 主要更新文件，所有改动都在此文件 |

### 3.2 需要创建的文件

| 文件 | 内容 |
|------|------|
| `anime_style_update_doc.md` | 更新文档，放在根目录 |

---

## 四、修改位置索引

| 行号范围 | 修改内容 |
|----------|----------|
| 7-8 | 添加 Canvas 和光标 HTML 元素 |
| 65-86 | 背景图片样式修改 |
| 131-133 | Section 间距调整 |
| 213-232 | 任务卡片玻璃效果 |
| 416-436 | 日志项玻璃效果 |
| 556-573 | 统计卡片玻璃效果 |
| 716-728 | 个人中心玻璃效果 |
| 1136+ | 添加新 CSS（Canvas、光标、动画） |
| 1580+ | 添加 JavaScript（樱花、光标类） |

---

## 五、预期效果

### 5.1 视觉效果
- 初音未来背景图，从清晰到模糊的渐变过渡
- 所有功能框呈现半透明毛玻璃效果
- 框体之间有明显间隔，圆角更加柔和

### 5.2 动态效果
- 樱花持续从屏幕顶部飘落
- 鼠标移动时产生樱花拖尾
- 光标带有磁性吸附感的跟随效果
- 悬停在交互元素上时光圈放大

### 5.3 性能考虑
- Canvas 动画使用 `requestAnimationFrame`
- 樱花数量根据屏幕大小动态计算
- 鼠标追随有节流机制

---

## 六、实施顺序

1. **背景图片效果** - 基础视觉层
2. **功能框玻璃效果** - 核心视觉更新
3. **间距和圆角调整** - 布局优化
4. **樱花飘落动画** - 动态效果层1
5. **鼠标樱花追随** - 动态效果层2
6. **磁性光标效果** - 交互增强
7. **创建更新文档** - 文档记录

---

## 七、验证清单

- [ ] 背景图片正确显示
- [ ] 渐变模糊效果自然
- [ ] 所有卡片半透明效果
- [ ] 卡片间距合适
- [ ] 圆角统一美观
- [ ] 樱花飘落流畅
- [ ] 鼠标樱花追随正常
- [ ] 磁性光标跟随流畅
- [ ] 悬停效果正确
- [ ] 文档创建完成

---

*计划结束*
