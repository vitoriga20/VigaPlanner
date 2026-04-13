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
let animationId: number
let petals: SakuraPetal[] = []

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

const animate = () => {
  if (!canvas.value) return
  
  const ctx = canvas.value.getContext('2d')
  if (!ctx) return
  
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
  
  animationId = requestAnimationFrame(animate)
}

const resize = () => {
  if (!canvas.value) return
  canvas.value.width = window.innerWidth
  canvas.value.height = window.innerHeight
}

onMounted(() => {
  resize()
  
  const petalCount = Math.floor((canvas.value!.width * canvas.value!.height) / 150000)
  petals = Array.from({ length: petalCount }, () => createPetal(canvas.value!.width, canvas.value!.height))
  
  animate()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  cancelAnimationFrame(animationId)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <canvas ref="canvas" class="sakura-canvas"></canvas>
</template>

<style scoped lang="scss">
.sakura-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1000;
}
</style>
