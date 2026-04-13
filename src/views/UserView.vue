<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { useAuthStore } from '@/stores/auth'
import { exportAllData } from '@/utils/export'
import { importAllData } from '@/utils/import'
import AnimeCard from '@/components/common/AnimeCard.vue'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import UserAvatar from '@/components/user/UserAvatar.vue'
import LevelBadge from '@/components/user/LevelBadge.vue'
import AchievementList from '@/components/user/AchievementList.vue'

const userStore = useUserStore()
const authStore = useAuthStore()

const user = computed(() => userStore.user)
const level = computed(() => userStore.level)

const isEditing = ref(false)
const nickname = ref(user.value?.nickname || '')

const handleAvatarChange = (avatar: string) => {
  userStore.updateUserInfo(undefined, avatar)
}

const handleSaveNickname = () => {
  if (nickname.value.trim()) {
    userStore.updateUserInfo(nickname.value.trim())
    isEditing.value = false
  }
}

const handleExport = () => {
  exportAllData()
}

const handleImport = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    try {
      await importAllData(file)
      window.location.reload()
    } catch (error) {
      console.error('Import failed:', error)
    }
  }
}

const handleLogout = () => {
  authStore.logout()
}
</script>

<template>
  <div class="user-view">
    <div class="view-header">
      <h1 class="view-title">
        <AppIcon name="user" :size="24" class="title-icon" />
        个人中心
      </h1>
    </div>
    
    <div class="user-content">
      <AnimeCard class="profile-card">
        <div class="profile-header">
          <UserAvatar 
            :avatar="user?.avatar || '🌸'" 
            size="lg"
            @change="handleAvatarChange"
          />
          <div class="profile-info">
            <div v-if="isEditing" class="edit-name">
              <input v-model="nickname" type="text" class="name-input" />
              <AnimeButton size="sm" @click="handleSaveNickname">保存</AnimeButton>
              <AnimeButton size="sm" type="secondary" @click="isEditing = false">取消</AnimeButton>
            </div>
            <h2 v-else class="user-name" @click="isEditing = true">
              {{ user?.nickname || '未设置昵称' }}
              <AppIcon name="edit" :size="14" class="edit-icon" />
            </h2>
            <LevelBadge :level="level.level" />
          </div>
        </div>
        
        <div class="profile-stats">
          <div class="stat-item">
            <span class="stat-value">{{ user?.totalPoints || 0 }}</span>
            <span class="stat-label">累计积分</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ user?.points || 0 }}</span>
            <span class="stat-label">当前积分</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ level.title }}</span>
            <span class="stat-label">当前称号</span>
          </div>
        </div>
      </AnimeCard>
      
      <AnimeCard class="achievements-card">
        <AchievementList />
      </AnimeCard>
      
      <AnimeCard class="actions-card">
        <h3 class="card-title">数据管理</h3>
        <div class="action-buttons">
          <AnimeButton @click="handleExport">
            <AppIcon name="upload" :size="16" class="btn-icon" />
            导出数据
          </AnimeButton>
          <label class="import-label">
            <input type="file" accept=".json" @change="handleImport" hidden />
            <AnimeButton type="secondary" as="span">
              <AppIcon name="download" :size="16" class="btn-icon" />
              导入数据
            </AnimeButton>
          </label>
        </div>
      </AnimeCard>

      <AnimeCard class="logout-card">
        <h3 class="card-title">账户管理</h3>
        <div class="action-buttons">
          <AnimeButton type="danger" @click="handleLogout">
            <AppIcon name="logout" :size="16" class="btn-icon" />
            退出登录
          </AnimeButton>
        </div>
      </AnimeCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.user-view {
  height: 100%;
  overflow-y: auto;
}

.view-header {
  margin-bottom: $spacing-lg;
}

.view-title {
  font-size: 24px;
  font-weight: 600;
  color: $gray-800;
  margin: 0;
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.title-icon {
  flex-shrink: 0;
}

.user-content {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.profile-card {
  padding: $spacing-xl;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: $spacing-xl;
  margin-bottom: $spacing-lg;
}

.profile-info {
  flex: 1;
}

.user-name {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-sm;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: $spacing-xs;
  
  .edit-icon {
    opacity: 0;
    transition: $transition-fast;
    color: $gray-500;
  }
  
  &:hover .edit-icon {
    opacity: 1;
  }
}

.edit-name {
  display: flex;
  gap: $spacing-sm;
  margin-bottom: $spacing-sm;
}

.name-input {
  padding: $spacing-sm;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: $border-radius-sm;
  
  &:focus {
    outline: none;
    border-color: $sakura;
  }
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: $spacing-lg;
  padding-top: $spacing-lg;
  border-top: 1px solid rgba(255, 255, 255, 0.3);
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: 700;
  color: $sakura;
}

.stat-label {
  font-size: $font-size-sm;
  color: $gray-500;
}

.achievements-card {
  padding: $spacing-lg;
}

.actions-card {
  padding: $spacing-lg;
}

.logout-card {
  padding: $spacing-lg;
}

.card-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  margin: 0 0 $spacing-md;
}

.action-buttons {
  display: flex;
  gap: $spacing-md;
}

.btn-icon {
  margin-right: $spacing-xs;
}

.import-label {
  cursor: pointer;
}
</style>
