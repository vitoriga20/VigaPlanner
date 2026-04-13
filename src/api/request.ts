import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

const request: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 每次请求都从localStorage获取最新的token
    const token = localStorage.getItem('token')
    console.log('[Request Interceptor] Token from localStorage:', token ? 'exists' : 'null')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
      console.log('[Request Interceptor] Set Authorization header')
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

let isRefreshing = false
let refreshSubscribers: Array<(token: string) => void> = []

function subscribeTokenRefresh(callback: (token: string) => void) {
  refreshSubscribers.push(callback)
}

function onTokenRefreshed(token: string) {
  refreshSubscribers.forEach(callback => callback(token))
  refreshSubscribers = []
}

request.interceptors.response.use(
  (response) => {
    return response.data
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token: string) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`
            }
            resolve(request(originalRequest))
          })
        })
      }
      
      originalRequest._retry = true
      isRefreshing = true
      
      const refreshToken = localStorage.getItem('refreshToken')
      
      if (!refreshToken) {
        isRefreshing = false
        const authStore = useAuthStore()
        authStore.logout()
        router.push('/login')
        return Promise.reject(error)
      }
      
      try {
        const response = await axios.post(`${BASE_URL}/auth/refresh`, {
          refreshToken
        })
        
        // 检查响应格式
        const responseData = response.data
        console.log('[Token Refresh] Response:', responseData)
        
        if (responseData.success && responseData.data) {
          const { token, refreshToken: newRefreshToken } = responseData.data
          console.log('[Token Refresh] New token:', token ? 'exists' : 'null')
          console.log('[Token Refresh] New token value (first 20 chars):', token?.substring(0, 20))
          console.log('[Token Refresh] New refresh token:', newRefreshToken ? 'exists' : 'null')
          
          localStorage.setItem('token', token)
          localStorage.setItem('refreshToken', newRefreshToken)
          
          // 更新auth store中的状态
          const authStore = useAuthStore()
          authStore.setTokens(token, newRefreshToken)
          console.log('[Token Refresh] Updated localStorage and auth store')
          
          onTokenRefreshed(token)
          
          console.log('[Token Refresh] Retrying original request...')
          
          // 创建新的请求配置，避免使用可能过时的原始配置
          const retryConfig = {
            ...originalRequest,
            headers: {
              ...originalRequest.headers,
              Authorization: `Bearer ${token}`
            },
            _retry: true  // 标记为已重试，防止无限循环
          }
          
          return request(retryConfig)
        } else {
          throw new Error('Invalid refresh response')
        }
      } catch (refreshError) {
        console.error('[Token Refresh] Error:', refreshError)
        isRefreshing = false
        const authStore = useAuthStore()
        authStore.logout()
        router.push('/login')
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }
    
    return Promise.reject(error)
  }
)

export default request
