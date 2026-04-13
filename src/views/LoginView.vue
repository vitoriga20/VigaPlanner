<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AnimeCard from '@/components/common/AnimeCard.vue'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')

const handleSubmit = async () => {
  if (!username.value.trim() || !password.value.trim()) {
    errorMessage.value = '请输入用户名和密码'
    return
  }
  
  isSubmitting.value = true
  errorMessage.value = ''
  
  try {
    const success = await authStore.login(
      username.value.trim(),
      password.value,
      rememberMe.value
    )
    
    if (success) {
      router.push('/tasks')
    } else {
      errorMessage.value = authStore.error || '登录失败'
    }
  } catch (err) {
    errorMessage.value = '登录失败，请稍后重试'
  } finally {
    isSubmitting.value = false
  }
}

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}
</script>

<template>
  <div class="login-page">
    <div class="login-bg"></div>
    
    <div class="login-content">
      <AnimeCard class="login-card">
        <div class="login-header">
          <div class="logo-wrapper">
            <AppIcon name="sakura" :size="40" class="logo-icon" />
          </div>
          <h1 class="login-title">VigaPlanner</h1>
          <p class="login-subtitle">游戏化任务打卡 · 时间日志追踪</p>
        </div>
        
        <form class="login-form" @submit.prevent="handleSubmit">
          <div class="form-group">
            <label class="form-label">用户名</label>
            <div class="input-wrapper">
              <AppIcon name="user" :size="18" class="input-icon" />
              <input
                v-model="username"
                type="text"
                class="anime-input"
                placeholder="请输入用户名"
                autocomplete="username"
              />
            </div>
          </div>
          
          <div class="form-group">
            <label class="form-label">密码</label>
            <div class="input-wrapper">
              <AppIcon name="lock" :size="18" class="input-icon" />
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="anime-input"
                placeholder="请输入密码"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="password-toggle"
                @click="togglePasswordVisibility"
              >
                <AppIcon :name="showPassword ? 'eye-off' : 'eye'" :size="18" />
              </button>
            </div>
          </div>
          
          <div class="form-options">
            <label class="remember-me">
              <input v-model="rememberMe" type="checkbox" class="checkbox" />
              <span class="checkbox-label">记住我</span>
            </label>
          </div>
          
          <div v-if="errorMessage" class="error-message">
            <AppIcon name="warning" :size="16" class="error-icon" />
            {{ errorMessage }}
          </div>
          
          <AnimeButton
            class="submit-btn"
            :disabled="isSubmitting"
            @click="handleSubmit"
          >
            {{ isSubmitting ? '登录中...' : '登 录' }}
          </AnimeButton>
        </form>
        
        <div class="login-footer">
          <span class="version">v1.0.0</span>
        </div>
      </AnimeCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  padding: $spacing-xl;
}

.login-bg {
  position: fixed;
  inset: 0;
  background: linear-gradient(135deg, $kinari-light 0%, $white 50%, $sakura-light 100%);
  z-index: -1;
  
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: url('@/assets/ANIME-PICTURES.NET_-_911903-1500x2122-vocaloid-hatsune+miku-40hara-single-long+hair-tall+image.jpg') center/cover no-repeat;
    opacity: 0.1;
  }
}

.login-content {
  width: 100%;
  max-width: 400px;
  animation: fade-in 0.5s ease forwards;
}

.login-card {
  padding: $spacing-xl;
}

.login-header {
  text-align: center;
  margin-bottom: $spacing-xl;
}

.logo-wrapper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  background: $sakura-gradient;
  border-radius: 50%;
  margin-bottom: $spacing-md;
  box-shadow: 0 4px 20px rgba($sakura, 0.3);
}

.logo-icon {
  color: $white;
}

.login-title {
  font-size: 28px;
  font-weight: 700;
  color: $gray-800;
  margin: 0 0 $spacing-xs;
}

.login-subtitle {
  font-size: $font-size-sm;
  color: $gray-600;
  margin: 0;
}

.login-form {
  margin-bottom: $spacing-lg;
}

.form-group {
  margin-bottom: $spacing-lg;
}

.form-label {
  display: block;
  margin-bottom: $spacing-sm;
  font-weight: 500;
  font-size: $font-size-sm;
  color: $gray-700;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: $spacing-md;
  color: $gray-500;
  pointer-events: none;
}

.anime-input {
  width: 100%;
  padding: $spacing-md $spacing-md $spacing-md 44px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius-sm;
  font-size: $font-size-base;
  color: $gray-800;
  transition: $transition-base;
  
  &:focus {
    outline: none;
    background: rgba(255, 255, 255, 0.8);
    border-color: $sakura;
    box-shadow: 0 0 0 3px rgba($sakura, 0.2);
  }
  
  &::placeholder {
    color: $gray-500;
  }
}

.password-toggle {
  position: absolute;
  right: $spacing-md;
  background: none;
  border: none;
  color: $gray-500;
  cursor: pointer;
  padding: $spacing-xs;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: $transition-fast;
  
  &:hover {
    color: $sakura;
  }
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: $spacing-lg;
}

.remember-me {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  cursor: pointer;
}

.checkbox {
  width: 16px;
  height: 16px;
  accent-color: $sakura;
  cursor: pointer;
}

.checkbox-label {
  font-size: $font-size-sm;
  color: $gray-600;
}

.error-message {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-sm $spacing-md;
  background: rgba($danger, 0.1);
  border-radius: $border-radius-sm;
  color: $danger;
  font-size: $font-size-sm;
  margin-bottom: $spacing-md;
}

.error-icon {
  flex-shrink: 0;
}

.submit-btn {
  width: 100%;
  padding: $spacing-md;
  font-size: $font-size-lg;
}

.login-footer {
  text-align: center;
  padding-top: $spacing-lg;
  border-top: 1px solid rgba(255, 255, 255, 0.3);
}

.version {
  font-size: $font-size-xs;
  color: $gray-500;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
