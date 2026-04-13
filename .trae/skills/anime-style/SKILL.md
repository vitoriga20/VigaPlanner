---
name: "anime-style"
description: "Creates anime-style UI with glassmorphism, sakura animations, and magnetic cursor. Invoke when user wants to create anime/二次元 style interfaces."
---

# Anime Style UI Creator

This skill helps you create beautiful anime-style (二次元风格) user interfaces with glassmorphism effects, sakura animations, and magnetic cursor effects.

## When to Invoke

- User wants to create an anime-style interface
- User mentions 二次元、动漫、樱花、glassmorphism
- User wants magnetic cursor effects
- User wants sakura falling animations
- User asks for glass-effect UI components

## How to Use

---

### Part 1: Core Visual Effects

#### 1.1 Background Image with Gradient Blur

Create a background that is clear at the top and gradually blurs towards the bottom:

```css
.anime-page-bg {
  min-height: 100vh;
  background: url('path/to/anime-image.jpg');
  background-size: cover;
  background-position: center top;
  background-attachment: fixed;
  position: relative;
}

.anime-page-bg::before {
  content: '';
  position: fixed;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    transparent 20%,
    rgba(255, 255, 255, 0.15) 40%,
    rgba(255, 255, 255, 0.75) 100%
  );
  pointer-events: none;
  z-index: 0;
}

.anime-page-bg::after {
  content: '';
  position: fixed;
  inset: 0;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.6) 100%
  );
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.6) 100%
  );
  pointer-events: none;
  z-index: 1;
}
```

#### 1.2 Glassmorphism Cards

Create semi-transparent glass-effect cards:

```css
.anime-card {
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 24px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.anime-card:hover {
  transform: translateY(-4px);
  box-shadow: 
    0 12px 40px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.65);
}
```

---

### Part 2: Sakura Animations

#### 2.1 Falling Sakura (Canvas)

Create a canvas-based sakura falling animation:

```html
<canvas id="sakura-canvas"></canvas>
```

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
    ctx.beginPath();
    ctx.fillStyle = '#ffb7c5';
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
    const petalCount = Math.floor((this.canvas.width * this.canvas.height) / 150000);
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

#### 2.2 Cursor Sakura Trail

Create sakura petals that follow the cursor:

```html
<div id="cursor-sakura-container"></div>
```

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

```javascript
class CursorSakura {
  constructor() {
    this.container = document.getElementById('cursor-sakura-container');
    this.lastX = 0;
    this.lastY = 0;
    this.threshold = 50;
    this.chance = 0.25;
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
  }

  onMouseMove(e) {
    const distance = Math.sqrt(
      Math.pow(e.clientX - this.lastX, 2) + 
      Math.pow(e.clientY - this.lastY, 2)
    );
    if (distance > this.threshold && Math.random() < this.chance) {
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
    sakura.style.fontSize = `${Math.random() * 8 + 10}px`;
    this.container.appendChild(sakura);
    setTimeout(() => sakura.remove(), 1000);
  }
}
```

---

### Part 3: Magnetic Cursor (Corner Frame Style)

#### 3.1 HTML Structure

```html
<div id="magnetic-cursor">
  <div class="cursor-dot"></div>
  <div class="cursor-ring">
    <div class="cursor-corner top-left"></div>
    <div class="cursor-corner top-right"></div>
    <div class="cursor-corner bottom-left"></div>
    <div class="cursor-corner bottom-right"></div>
  </div>
</div>
```

#### 3.2 CSS Styles

```css
#magnetic-cursor {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
}

.cursor-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  background: linear-gradient(135deg, #ff6b9d, #ff8fab);
  border-radius: 2px;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 10px rgba(255, 107, 157, 0.5);
}

.cursor-ring {
  position: absolute;
  width: 40px;
  height: 20px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.cursor-corner {
  position: absolute;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255, 107, 157, 0.5);
  transition: 
    width 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94),
    height 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94),
    border-color 0.3s ease;
}

.cursor-corner.top-left {
  top: 0; left: 0;
  border-right: none; border-bottom: none;
  border-radius: 6px 0 0 0;
}

.cursor-corner.top-right {
  top: 0; right: 0;
  border-left: none; border-bottom: none;
  border-radius: 0 6px 0 0;
}

.cursor-corner.bottom-left {
  bottom: 0; left: 0;
  border-right: none; border-top: none;
  border-radius: 0 0 0 6px;
}

.cursor-corner.bottom-right {
  bottom: 0; right: 0;
  border-left: none; border-top: none;
  border-radius: 0 0 6px 0;
}

.cursor-ring.hover .cursor-corner {
  border-color: rgba(255, 107, 157, 0.8);
}

.cursor-ring.magnetic .cursor-corner {
  border-color: rgba(255, 107, 157, 1);
}

body {
  cursor: none;
}
```

#### 3.3 JavaScript Implementation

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
    
    this.dotSpeed = 0.4;
    this.ringSpeed = 0.15;
    
    this.isHovering = false;
    this.hoverElement = null;
    this.magneticRadius = 100;
    
    this.currentWidth = 40;
    this.currentHeight = 20;
    this.targetWidth = 40;
    this.targetHeight = 20;
    this.sizeSpeed = 0.15;
    
    this.init();
    this.animate();
  }

  init() {
    document.addEventListener('mousemove', (e) => {
      this.cursorX = e.clientX;
      this.cursorY = e.clientY;
    });

    const buttons = document.querySelectorAll('.anime-btn');
    
    buttons.forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        this.isHovering = true;
        this.hoverElement = btn;
        this.ring.classList.add('hover', 'magnetic');
        const rect = btn.getBoundingClientRect();
        this.targetWidth = rect.width + 16;
        this.targetHeight = rect.height + 12;
      });
      
      btn.addEventListener('mouseleave', () => {
        this.isHovering = false;
        this.hoverElement = null;
        this.ring.classList.remove('hover', 'magnetic');
        this.targetWidth = 40;
        this.targetHeight = 20;
      });
    });

    const inputs = document.querySelectorAll('input');
    
    inputs.forEach(input => {
      input.addEventListener('mouseenter', () => {
        this.ring.classList.add('hover', 'magnetic');
        const rect = input.getBoundingClientRect();
        this.targetWidth = rect.width + 8;
        this.targetHeight = rect.height + 8;
      });
      
      input.addEventListener('mouseleave', () => {
        this.ring.classList.remove('hover', 'magnetic');
        this.targetWidth = 40;
        this.targetHeight = 20;
      });
    });
  }

  animate() {
    let targetX = this.cursorX;
    let targetY = this.cursorY;
    
    if (this.isHovering && this.hoverElement) {
      const rect = this.hoverElement.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = centerX - this.cursorX;
      const dy = centerY - this.cursorY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < this.magneticRadius) {
        const strength = (1 - distance / this.magneticRadius) * 0.6;
        targetX += dx * strength;
        targetY += dy * strength;
      }
    }
    
    this.dotX += (targetX - this.dotX) * this.dotSpeed;
    this.dotY += (targetY - this.dotY) * this.dotSpeed;
    this.ringX += (targetX - this.ringX) * this.ringSpeed;
    this.ringY += (targetY - this.ringY) * this.ringSpeed;
    this.currentWidth += (this.targetWidth - this.currentWidth) * this.sizeSpeed;
    this.currentHeight += (this.targetHeight - this.currentHeight) * this.sizeSpeed;
    
    this.dot.style.left = `${this.dotX}px`;
    this.dot.style.top = `${this.dotY}px`;
    this.ring.style.left = `${this.ringX}px`;
    this.ring.style.top = `${this.ringY}px`;
    this.ring.style.width = `${this.currentWidth}px`;
    this.ring.style.height = `${this.currentHeight}px`;
    
    requestAnimationFrame(() => this.animate());
  }
}
```

---

### Part 4: Initialization

```javascript
document.addEventListener('DOMContentLoaded', () => {
  new SakuraRain();
  new CursorSakura();
  new MagneticCursor();
});
```

---

## Color Palette

| Name | Light | Normal | Dark |
|------|-------|--------|------|
| Sakura (樱粉) | #f8b4be | #eb6b7f | #b73d52 |
| Matcha (抹茶) | #a8d194 | #5f9e45 | #3d662e |
| Ai (靛蓝) | #8fb4d6 | #3c70a6 | #28476e |
| Kinari (麻灰) | #f5ead4 | #e5cb9e | #a07746 |

---

## Example

**Input**: "Create an anime-style task card component"

**Output**:
```html
<div class="anime-card">
  <div class="card-pattern"></div>
  <div class="card-content">
    <div class="card-header">
      <div class="card-checkbox">
        <div class="checkbox-inner"></div>
      </div>
      <div class="card-info">
        <span class="card-title">Task Title</span>
        <span class="card-desc">Task description</span>
      </div>
    </div>
  </div>
</div>
```

---

## Important Notes - MANDATORY CHECKLIST

- [ ] Always include `-webkit-` prefix for `backdrop-filter` and `mask-image` (Safari support)
- [ ] Use `requestAnimationFrame` for smooth animations
- [ ] Sakura petal count: `Math.floor((width * height) / 150000)` for optimal performance
- [ ] Cursor sakura threshold: 50px distance, 25% chance
- [ ] Magnetic strength: 0.6 (60% max attraction)
- [ ] Glass card background: `rgba(255, 255, 255, 0.55)` with `blur(16px)`
- [ ] Hide default cursor with `body { cursor: none; }`
- [ ] Test on multiple browsers (Chrome, Firefox, Safari, Edge)
- [ ] Consider `prefers-reduced-motion` for accessibility
