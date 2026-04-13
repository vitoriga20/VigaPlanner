<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import SakuraRain from '@/components/common/SakuraRain.vue'
import CursorSakura from '@/components/common/CursorSakura.vue'
import MagneticCursor from '@/components/common/MagneticCursor.vue'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import { useTaskStore } from '@/stores/task'

const router = useRouter()
const authStore = useAuthStore()
const userStore = useUserStore()
const taskStore = useTaskStore()

async function loadUserData() {
  try {
    userStore.loadUserFromStorage()
    
    await Promise.all([
      userStore.fetchUser(),
      taskStore.fetchTasks(),
      taskStore.fetchRecords()
    ])
  } catch (err) {
    console.error('加载用户数据失败:', err)
  }
}

onMounted(async () => {
  const token = localStorage.getItem('token')
  const refreshToken = localStorage.getItem('refreshToken')
  
  if (token && refreshToken) {
    authStore.loadUserFromStorage()
    
    const isValid = await authStore.autoLogin()
    if (!isValid) {
      router.push('/login')
    } else {
      await loadUserData()
    }
  }
})

watch(() => authStore.isLoggedIn, async (isLoggedIn) => {
  if (isLoggedIn) {
    await loadUserData()
  }
})
</script>

<template>
  <div class="app-container anime-page-bg">
    <SakuraRain />
    <CursorSakura />
    <MagneticCursor />
    <router-view />
  </div>
</template>

<style lang="scss">
@use '@/assets/styles/global.scss';
@use '@/assets/styles/anime.scss';

.app-container {
  min-height: 100vh;
  position: relative;
}
</style>
