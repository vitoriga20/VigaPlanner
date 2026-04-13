<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/stores/user'
import AppIcon from '@/components/common/AppIcon.vue'

const userStore = useUserStore()

const achievements = computed(() => userStore.achievements)

const allAchievements = [
  { type: 'first_check', icon: 'sprout', name: '初次打卡', description: '完成第一次任务打卡' },
  { type: 'streak_7', icon: 'fire', name: '连续7天', description: '连续打卡7天' },
  { type: 'month_champion', icon: 'trophy', name: '月度冠军', description: '单月完成率100%' },
  { type: 'log_master', icon: 'log', name: '日志达人', description: '累计记录100条日志' },
  { type: 'points_100', icon: 'star', name: '百分达人', description: '累计获得100积分' }
]

const earnedTypes = computed(() => 
  new Set(achievements.value.map(a => a.type))
)
</script>

<template>
  <div class="achievement-list">
    <h3 class="list-title">
      <AppIcon name="trophy" :size="20" class="title-icon" />
      成就徽章 ({{ achievements.length }}/{{ allAchievements.length }})
    </h3>
    <div class="achievements-grid">
      <div 
        v-for="ach in allAchievements" 
        :key="ach.type"
        class="achievement-item"
        :class="{ earned: earnedTypes.has(ach.type) }"
      >
        <AppIcon :name="ach.icon" :size="24" class="achievement-icon" />
        <div class="achievement-info">
          <span class="achievement-name">{{ ach.name }}</span>
          <span class="achievement-desc">{{ ach.description }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.achievement-list {
  padding: $spacing-md;
}

.list-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-md;
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.title-icon {
  flex-shrink: 0;
  color: $sakura;
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: $spacing-md;
}

.achievement-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-md;
  background: rgba(255, 255, 255, 0.4);
  border-radius: $border-radius;
  opacity: 0.5;
  filter: grayscale(1);
  transition: $transition-base;
  
  &.earned {
    opacity: 1;
    filter: none;
    background: rgba($sakura, 0.1);
  }
}

.achievement-icon {
  flex-shrink: 0;
}

.achievement-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.achievement-name {
  font-weight: 500;
  color: $gray-700;
}

.achievement-desc {
  font-size: $font-size-xs;
  color: $gray-500;
}
</style>
