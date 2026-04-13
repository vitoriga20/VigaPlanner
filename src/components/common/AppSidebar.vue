<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from './AppIcon.vue'

const route = useRoute()
const router = useRouter()

const isCollapsed = ref(false)

const navItems = [
  { path: '/tasks', icon: 'task', label: '任务' },
  { path: '/logs', icon: 'log', label: '日志' },
  { path: '/stats', icon: 'stats', label: '统计' },
  { path: '/user', icon: 'user', label: '用户' }
]

const currentPath = computed(() => route.path)

const navigate = (path: string) => {
  router.push(path)
}

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value
}
</script>

<template>
  <aside class="app-sidebar" :class="{ collapsed: isCollapsed }">
    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.path"
        class="nav-item"
        :class="{ active: currentPath.startsWith(item.path) }"
        @click="navigate(item.path)"
      >
        <AppIcon :name="item.icon" :size="18" class="nav-icon" />
        <span v-if="!isCollapsed" class="nav-label">{{ item.label }}</span>
      </button>
    </nav>
    
    <button class="collapse-btn" @click="toggleCollapse">
      <AppIcon :name="isCollapsed ? 'arrowRight' : 'arrowLeft'" :size="16" />
    </button>
  </aside>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;

.app-sidebar {
  width: $sidebar-width;
  height: calc(100vh - 60px);
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border-right: 1px solid rgba(255, 255, 255, 0.6);
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease;
  
  &.collapsed {
    width: $sidebar-collapsed-width;
    
    .nav-item {
      justify-content: center;
      padding: $spacing-md;
    }
  }
}

.sidebar-nav {
  flex: 1;
  padding: $spacing-md;
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  padding: $spacing-md;
  background: transparent;
  border: none;
  border-radius: $border-radius;
  cursor: pointer;
  transition: $transition-base;
  color: $gray-700;
  font-size: $font-size-base;
  
  &:hover {
    background: rgba($sakura, 0.1);
    color: $sakura;
  }
  
  &.active {
    background: rgba($sakura, 0.2);
    color: $sakura;
    font-weight: 500;
  }
}

.nav-icon {
  font-size: 18px;
}

.collapse-btn {
  padding: $spacing-md;
  background: transparent;
  border: none;
  border-top: 1px solid rgba(255, 255, 255, 0.6);
  cursor: pointer;
  color: $gray-500;
  transition: $transition-fast;
  
  &:hover {
    color: $sakura;
    background: rgba($sakura, 0.1);
  }
}
</style>
