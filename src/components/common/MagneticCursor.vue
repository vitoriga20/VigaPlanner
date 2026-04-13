<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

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
let currentHeight = 40
let targetWidth = 40
let targetHeight = 40
const sizeSpeed = 0.15

let animationId: number | null = null

const interactiveSelector = '.anime-btn, button, input, textarea, .toggle-btn, .chart-tab, .nav-item, .collapse-btn, .section-header, .password-toggle, a, [role="button"]'

const resetCursorState = () => {
  isHovering = false
  hoverElement = null
  ring.value?.classList.remove('hover', 'magnetic')
  targetWidth = 40
  targetHeight = 40
}

const onMouseMove = (e: MouseEvent) => {
  cursorX = e.clientX
  cursorY = e.clientY
}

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

const onDocumentMouseOver = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  const interactive = isInteractiveElement(target)
  if (interactive) {
    isHovering = true
    hoverElement = interactive
    ring.value?.classList.add('hover', 'magnetic')
    const rect = interactive.getBoundingClientRect()
    targetWidth = rect.width + 16
    targetHeight = rect.height + 16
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
      ring.value?.classList.remove('hover', 'magnetic')
      targetWidth = 40
      targetHeight = 40
    }
  }
}

const animate = () => {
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

  animationId = requestAnimationFrame(animate)
}

const router = useRouter()

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseover', onDocumentMouseOver)
  document.addEventListener('mouseout', onDocumentMouseOut)
  animate()

  router.afterEach(() => {
    resetCursorState()
  })
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseover', onDocumentMouseOver)
  document.removeEventListener('mouseout', onDocumentMouseOut)
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
  }
})
</script>

<template>
  <div id="magnetic-cursor">
    <div ref="dot" class="cursor-dot"></div>
    <div ref="ring" class="cursor-ring">
      <div class="cursor-corner top-left"></div>
      <div class="cursor-corner top-right"></div>
      <div class="cursor-corner bottom-left"></div>
      <div class="cursor-corner bottom-right"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
#magnetic-cursor {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
  cursor: none;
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
  height: 40px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  animation: slow-spin 8s linear infinite;
}

.cursor-ring.hover,
.cursor-ring.magnetic {
  animation: none;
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
  top: 0;
  left: 0;
  border-right: none;
  border-bottom: none;
  border-radius: 6px 0 0 0;
}

.cursor-corner.top-right {
  top: 0;
  right: 0;
  border-left: none;
  border-bottom: none;
  border-radius: 0 6px 0 0;
}

.cursor-corner.bottom-left {
  bottom: 0;
  left: 0;
  border-right: none;
  border-top: none;
  border-radius: 0 0 0 6px;
}

.cursor-corner.bottom-right {
  bottom: 0;
  right: 0;
  border-left: none;
  border-top: none;
  border-radius: 0 0 6px 0;
}

.cursor-ring.hover .cursor-corner,
.cursor-ring.magnetic .cursor-corner {
  border-color: rgba(255, 107, 157, 0.8);
}

@keyframes slow-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}
</style>
