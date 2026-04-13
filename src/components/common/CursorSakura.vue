<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const container = ref<HTMLDivElement | null>(null)
let lastX = 0
let lastY = 0
const threshold = 50
const chance = 0.25

const onMouseMove = (e: MouseEvent) => {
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
  if (!container.value) return
  
  const sakura = document.createElement('div')
  sakura.className = 'cursor-sakura'
  sakura.innerHTML = '🌸'
  sakura.style.left = `${x - 10}px`
  sakura.style.top = `${y - 10}px`
  sakura.style.fontSize = `${Math.random() * 8 + 10}px`
  
  container.value.appendChild(sakura)
  setTimeout(() => sakura.remove(), 1000)
}

onMounted(() => {
  document.addEventListener('mousemove', onMouseMove)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
})
</script>

<template>
  <div ref="container" class="cursor-sakura-container"></div>
</template>

<style scoped lang="scss">
.cursor-sakura-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1001;
  overflow: hidden;
}

:deep(.cursor-sakura) {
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
</style>
