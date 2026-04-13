import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api'
import type { User } from '@/types/api'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const isLoggedIn = computed(() => !!token.value)

  function setTokens(newToken: string, newRefreshToken: string) {
    token.value = newToken
    refreshToken.value = newRefreshToken
    localStorage.setItem('token', newToken)
    localStorage.setItem('refreshToken', newRefreshToken)
  }

  function clearAuth() {
    token.value = null
    refreshToken.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
  }

  async function login(username: string, password: string, rememberMe: boolean = false): Promise<boolean> {
    isLoading.value = true
    error.value = null

    try {
      const response = await authApi.login(username, password)
      
      if (response.success && response.data) {
        const { user: userData, token: tokenData, refreshToken: refreshData } = response.data
        
        setTokens(tokenData, refreshData)
        localStorage.setItem('user', JSON.stringify(userData))
        
        if (!rememberMe) {
          sessionStorage.setItem('sessionActive', 'true')
        }
        
        return true
      } else {
        error.value = response.message || '登录失败'
        return false
      }
    } catch (err: any) {
      error.value = err.response?.data?.message || '登录失败，请检查网络连接'
      console.error('Login error:', err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function autoLogin(): Promise<boolean> {
    const savedRefreshToken = localStorage.getItem('refreshToken')
    if (!savedRefreshToken) {
      return false
    }

    isLoading.value = true

    try {
      const response = await authApi.autoLogin(savedRefreshToken)
      
      if (response.success && response.data) {
        const { user: userData, token: tokenData, refreshToken: refreshData } = response.data
        
        setTokens(tokenData, refreshData)
        localStorage.setItem('user', JSON.stringify(userData))
        
        return true
      } else {
        clearAuth()
        return false
      }
    } catch (err) {
      console.error('Auto login error:', err)
      clearAuth()
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function logout() {
    const hasToken = !!token.value
    
    try {
      if (hasToken) {
        await authApi.logout()
      }
    } catch (err) {
      console.error('Logout API error:', err)
    } finally {
      clearAuth()
      router.push('/login')
    }
  }

  async function refreshTokens(): Promise<boolean> {
    const savedRefreshToken = localStorage.getItem('refreshToken')
    if (!savedRefreshToken) {
      return false
    }

    try {
      const response = await authApi.refresh(savedRefreshToken)
      
      if (response.success && response.data) {
        const { token: tokenData, refreshToken: refreshData } = response.data
        setTokens(tokenData, refreshData)
        return true
      }
      return false
    } catch (err) {
      clearAuth()
      return false
    }
  }

  function loadUserFromStorage(): User | null {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      try {
        return JSON.parse(savedUser)
      } catch {
        return null
      }
    }
    return null
  }

  return {
    token,
    refreshToken,
    isLoading,
    error,
    isLoggedIn,
    setTokens,
    clearAuth,
    login,
    autoLogin,
    logout,
    refreshTokens,
    loadUserFromStorage
  }
})
