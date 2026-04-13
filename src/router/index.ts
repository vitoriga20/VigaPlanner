import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/views/LayoutView.vue'),
    redirect: '/tasks',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'tasks',
        name: 'Tasks',
        component: () => import('@/views/TaskView.vue')
      },
      {
        path: 'logs',
        name: 'Logs',
        component: () => import('@/views/LogView.vue')
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('@/views/StatsView.vue')
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/UserView.vue')
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/SettingsView.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, _from, next) => {
  const userStore = useUserStore()
  const token = localStorage.getItem('token')
  const isLoggedIn = !!token
  
  if (to.meta.requiresAuth !== false && !isLoggedIn) {
    next('/login')
  } else if (to.path === '/login' && isLoggedIn) {
    if (!userStore.user) {
      userStore.loadUserFromStorage()
    }
    next('/tasks')
  } else {
    if (isLoggedIn && !userStore.user) {
      userStore.loadUserFromStorage()
    }
    next()
  }
})

export default router
