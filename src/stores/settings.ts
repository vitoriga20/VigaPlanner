import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AppSettings } from '@/types'
import { getStorage, setStorage } from '@/utils/storage'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>(
    getStorage<AppSettings>('settings') || {
      theme: 'light',
      language: 'zh-CN',
      notifications: true,
      autoBackup: false,
      lastBackupDate: ''
    }
  )

  function updateSettings(updates: Partial<AppSettings>) {
    settings.value = { ...settings.value, ...updates }
    setStorage('settings', settings.value)
  }

  function setTheme(theme: 'light' | 'dark' | 'auto') {
    updateSettings({ theme })
  }

  return { settings, updateSettings, setTheme }
})
