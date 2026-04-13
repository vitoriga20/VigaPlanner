import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, Achievement } from '@/types'
import { userApi } from '@/api'
import { getLevelByPoints } from '@/utils/points'
import { useAuthStore } from './auth'

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  const achievements = ref<Achievement[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const level = computed(() => user.value ? getLevelByPoints(user.value.totalPoints) : { level: 1, title: '新手上路' })

  function loadUserFromStorage() {
    const authStore = useAuthStore()
    const savedUser = authStore.loadUserFromStorage()
    if (savedUser) {
      user.value = savedUser as User
    }
  }

  async function fetchUser() {
    const authStore = useAuthStore()
    if (!authStore.isLoggedIn) {
      loadUserFromStorage()
      return
    }

    isLoading.value = true
    error.value = null

    try {
      const response = await userApi.getProfile()
      if (response.success && response.data) {
        user.value = response.data
        localStorage.setItem('user', JSON.stringify(response.data))
      }
    } catch (err: any) {
      console.error('获取用户信息失败:', err)
      loadUserFromStorage()
    } finally {
      isLoading.value = false
    }
  }

  async function updateUserInfo(nickname?: string, avatar?: string) {
    if (!user.value) return

    isLoading.value = true
    error.value = null

    try {
      const response = await userApi.updateProfile({
        nickname,
        avatar
      })
      
      if (response.success && response.data) {
        user.value = response.data
        localStorage.setItem('user', JSON.stringify(response.data))
      }
    } catch (err: any) {
      console.error('更新用户信息失败:', err)
      if (user.value) {
        if (nickname) user.value.nickname = nickname
        if (avatar) user.value.avatar = avatar
      }
    } finally {
      isLoading.value = false
    }
  }

  async function fetchAchievements() {
    const authStore = useAuthStore()
    if (!authStore.isLoggedIn) return

    try {
      const response = await userApi.getAchievements()
      if (response.success && response.data) {
        achievements.value = response.data
      }
    } catch (err) {
      console.error('获取成就失败:', err)
    }
  }

  function setUser(userData: User) {
    user.value = userData
  }

  function addPoints(points: number) {
    if (user.value) {
      user.value.points += points
      user.value.totalPoints += points
      user.value.level = getLevelByPoints(user.value.totalPoints).level
    }
  }

  return { 
    user, 
    achievements, 
    level, 
    isLoading,
    error,
    loadUserFromStorage,
    fetchUser, 
    updateUserInfo, 
    fetchAchievements,
    setUser,
    addPoints 
  }
})
