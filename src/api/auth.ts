import request from './request'
import type { LoginResponse, RefreshTokenResponse, User } from '@/types/api'
import type { ApiResponse } from '@/types/api'

export const authApi = {
  login(username: string, password: string): Promise<ApiResponse<LoginResponse>> {
    return request.post('/auth/login', { username, password })
  },
  
  autoLogin(refreshToken: string): Promise<ApiResponse<LoginResponse>> {
    return request.post('/auth/auto-login', { refreshToken })
  },
  
  refresh(refreshToken: string): Promise<ApiResponse<RefreshTokenResponse>> {
    return request.post('/auth/refresh', { refreshToken })
  },
  
  logout(): Promise<ApiResponse<void>> {
    return request.post('/auth/logout')
  },
  
  updatePassword(oldPassword: string, newPassword: string): Promise<ApiResponse<void>> {
    return request.put('/auth/password', { oldPassword, newPassword })
  }
}

export const userApi = {
  getProfile(): Promise<ApiResponse<User>> {
    return request.get('/users/me')
  },
  
  updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
    return request.put('/users/me', data)
  },
  
  updateSettings(settings: any): Promise<ApiResponse<User>> {
    return request.put('/users/me/settings', settings)
  },
  
  getStats(): Promise<ApiResponse<any>> {
    return request.get('/users/me/stats')
  },
  
  getAchievements(): Promise<ApiResponse<any[]>> {
    return request.get('/users/me/achievements')
  }
}

export const taskApi = {
  getTasks(): Promise<ApiResponse<any[]>> {
    return request.get('/tasks')
  },
  
  getTask(id: string): Promise<ApiResponse<any>> {
    return request.get(`/tasks/${id}`)
  },
  
  createTask(data: any): Promise<ApiResponse<any>> {
    return request.post('/tasks', data)
  },
  
  updateTask(id: string, data: any): Promise<ApiResponse<any>> {
    return request.put(`/tasks/${id}`, data)
  },
  
  deleteTask(id: string): Promise<ApiResponse<void>> {
    return request.delete(`/tasks/${id}`)
  },
  
  getTaskDates(id: string): Promise<ApiResponse<string[]>> {
    return request.get(`/tasks/${id}/dates`)
  }
}

export const recordApi = {
  getRecords(): Promise<ApiResponse<any[]>> {
    return request.get('/records')
  },
  
  getRecord(id: string): Promise<ApiResponse<any>> {
    return request.get(`/records/${id}`)
  },
  
  getRecordsByTask(taskId: string): Promise<ApiResponse<any[]>> {
    return request.get(`/records/task/${taskId}`)
  },
  
  getRecordsByDate(date: string): Promise<ApiResponse<any[]>> {
    return request.get(`/records/date/${date}`)
  },
  
  createRecord(data: any): Promise<ApiResponse<any>> {
    return request.post('/records', data)
  },
  
  updateRecord(id: string, data: any): Promise<ApiResponse<any>> {
    return request.put(`/records/${id}`, data)
  },
  
  deleteRecord(id: string): Promise<ApiResponse<void>> {
    return request.delete(`/records/${id}`)
  }
}

export const syncApi = {
  download(clientTimestamp?: number): Promise<ApiResponse<any>> {
    return request.get('/sync/download', { params: { clientTimestamp } })
  },
  
  upload(data: any): Promise<ApiResponse<any>> {
    return request.post('/sync/upload', data)
  },
  
  merge(data: any): Promise<ApiResponse<any>> {
    return request.post('/sync/merge', data)
  }
}
