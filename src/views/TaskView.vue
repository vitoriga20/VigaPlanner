<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTaskStore } from '@/stores/task'
import { formatDate } from '@/utils/date'
import type { Task } from '@/types'
import AnimeButton from '@/components/common/AnimeButton.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import TaskCard from '@/components/task/TaskCard.vue'
import TaskCreateForm from '@/components/task/TaskCreateForm.vue'
import TaskDetail from '@/components/task/TaskDetail.vue'
import TaskEditModal from '@/components/task/TaskEditModal.vue'
import TaskWeeklyView from '@/components/task/TaskWeeklyView.vue'

const taskStore = useTaskStore()

const showForm = ref(false)
const showDetail = ref(false)
const showDeleteConfirm = ref(false)
const taskToDelete = ref<Task | null>(null)
const selectedTask = ref<Task | null>(null)
const selectedDate = ref<string>('')
const viewMode = ref<'list' | 'calendar'>('list')

const showContextMenu = ref(false)
const contextMenuPosition = ref({ x: 0, y: 0 })
const contextMenuTask = ref<Task | null>(null)
const showEditModal = ref(false)
const taskToEdit = ref<Task | null>(null)

const collapsedSections = ref<Record<string, boolean>>({
  past: false,
  today: false,
  tomorrow: false,
  future: false,
  completed: true
})

function toggleSection(section: string) {
  collapsedSections.value[section] = !collapsedSections.value[section]
}

const todayStr = computed(() => formatDate(new Date(), 'YYYY-MM-DD'))
const tomorrowStr = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return formatDate(d, 'YYYY-MM-DD')
})
const dayAfterTomorrowStr = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 2)
  return formatDate(d, 'YYYY-MM-DD')
})

function getTaskDates(task: Task): string[] {
  return taskStore.getTaskDates(task)
}

function isCompleted(task: Task): boolean {
  if (task.completionType === 'continuous') {
    const dates = getTaskDates(task)
    return dates.every(date => taskStore.isTaskCompletedOnDate(task.id, date))
  }
  if (task.completionType === 'checkin') {
    return taskStore.isTaskFullyCompleted(task.id)
  }
  if (task.completionType === 'hybrid') {
    return taskStore.isTaskFullyCompleted(task.id)
  }
  return false
}

function getTaskSections(task: Task): Array<'past' | 'today' | 'tomorrow' | 'future' | 'completed'> {
  if (isCompleted(task)) return ['completed']

  const dates = getTaskDates(task)
  const sections: Array<'past' | 'today' | 'tomorrow' | 'future' | 'completed'> = []
  
  const hasPast = dates.some(d => d < todayStr.value)
  const hasToday = dates.includes(todayStr.value)
  const hasTomorrow = dates.includes(tomorrowStr.value)
  const hasDayAfterTomorrow = dates.includes(dayAfterTomorrowStr.value)
  const hasFuture = dates.some(d => d > dayAfterTomorrowStr.value)

  if (hasPast && !hasToday && !hasTomorrow && !hasDayAfterTomorrow && !hasFuture) {
    return ['past']
  }

  if (hasToday) sections.push('today')
  if (hasTomorrow || hasDayAfterTomorrow) sections.push('tomorrow')
  if (hasFuture) sections.push('future')

  return sections.length > 0 ? sections : ['past']
}

const pastTasks = computed(() =>
  taskStore.tasks.filter(t => t.isActive && getTaskSections(t).includes('past'))
)

const todayTasks = computed(() =>
  taskStore.tasks.filter(t => t.isActive && getTaskSections(t).includes('today'))
)

const tomorrowTasks = computed(() =>
  taskStore.tasks.filter(t => t.isActive && getTaskSections(t).includes('tomorrow'))
)

const futureTasks = computed(() =>
  taskStore.tasks.filter(t => t.isActive && getTaskSections(t).includes('future'))
)

const completedTasks = computed(() =>
  taskStore.tasks.filter(t => t.isActive && getTaskSections(t).includes('completed'))
)

const handleTaskClick = (task: Task, date: string) => {
  selectedTask.value = task
  selectedDate.value = date
  showDetail.value = true
}

const handleTaskCheck = (task: Task) => {
  selectedTask.value = task
  showDetail.value = true
}

const handleTaskDelete = (task: Task) => {
  taskToDelete.value = task
  showDeleteConfirm.value = true
}

const handleTaskContextMenu = (task: Task, position: { x: number, y: number }) => {
  contextMenuTask.value = task
  contextMenuPosition.value = position
  showContextMenu.value = true
}

const contextMenuItems = computed(() => {
  if (!contextMenuTask.value) return []
  return [
    { action: 'edit', label: '编辑任务', icon: '✏️' },
    { action: 'delete', label: '删除任务', icon: '🗑️', danger: true }
  ]
})

const handleMenuAction = (action: string) => {
  if (!contextMenuTask.value) return
  
  switch (action) {
    case 'edit':
      taskToEdit.value = contextMenuTask.value
      showEditModal.value = true
      break
    case 'delete':
      taskToDelete.value = contextMenuTask.value
      showDeleteConfirm.value = true
      break
  }
  
  showContextMenu.value = false
}

const confirmDelete = () => {
  if (taskToDelete.value) {
    taskStore.deleteTask(taskToDelete.value.id)
    taskToDelete.value = null
    showDeleteConfirm.value = false
  }
}

const cancelDelete = () => {
  taskToDelete.value = null
  showDeleteConfirm.value = false
}

const handleCreateTask = (taskData: any) => {
  taskStore.addTask(taskData)
  showForm.value = false
}

const getRecord = (taskId: string) => {
  return taskStore.getTodayRecord(taskId)
}

const currentDateTime = ref({
  date: '',
  time: '',
  weekday: ''
})

let timeInterval: number | null = null

function updateTime() {
  const now = new Date()
  currentDateTime.value = {
    date: formatDate(now, 'YYYY年MM月DD日'),
    time: formatDate(now, 'HH:mm'),
    weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()]
  }
}

onMounted(() => {
  updateTime()
  timeInterval = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
</script>

<template>
  <div class="task-view">
    <div class="view-header">
      <div class="title-area">
        <h1 class="view-title">
          <AppIcon name="task" :size="24" class="title-icon" />
          任务打卡
        </h1>
        <div class="current-time">
          <span class="date-text">{{ currentDateTime.date }}</span>
          <span class="weekday-text">{{ currentDateTime.weekday }}</span>
          <span class="time-text">{{ currentDateTime.time }}</span>
        </div>
      </div>
      <div class="view-actions">
        <div class="view-toggle">
          <button 
            class="toggle-btn" 
            :class="{ active: viewMode === 'list' }"
            @click="viewMode = 'list'"
          >列表</button>
          <button 
            class="toggle-btn" 
            :class="{ active: viewMode === 'calendar' }"
            @click="viewMode = 'calendar'"
          >规划</button>
        </div>
        <AnimeButton @click="showForm = true">+ 新建任务</AnimeButton>
      </div>
    </div>
    
    <div class="task-content">
      <template v-if="viewMode === 'list'">
        <div class="task-section past-section">
          <div class="section-header" @click="toggleSection('past')">
            <div class="section-title-wrap">
              <span class="collapse-icon" :class="{ collapsed: collapsedSections.past }">▼</span>
              <h2 class="section-title">过去 ({{ pastTasks.length }})</h2>
            </div>
            <span v-if="pastTasks.length > 0" class="past-warning">⚠️ 已过期</span>
          </div>
          <Transition name="collapse">
            <div v-show="!collapsedSections.past" class="task-list">
              <TaskCard
                v-for="task in pastTasks"
                :key="task.id"
                :task="task"
                :is-past="true"
                section="past"
                @click="handleTaskClick"
                @delete="handleTaskDelete"
                @contextmenu="handleTaskContextMenu"
              />
              <div v-if="pastTasks.length === 0" class="empty-hint">暂无过期任务</div>
            </div>
          </Transition>
        </div>
        
        <div class="task-section">
          <div class="section-header" @click="toggleSection('today')">
            <div class="section-title-wrap">
              <span class="collapse-icon" :class="{ collapsed: collapsedSections.today }">▼</span>
              <h2 class="section-title">今天 ({{ todayTasks.length }})</h2>
            </div>
          </div>
          <Transition name="collapse">
            <div v-show="!collapsedSections.today" class="task-list">
              <TaskCard
                v-for="task in todayTasks"
                :key="task.id"
                :task="task"
                :record="getRecord(task.id)"
                section="today"
                @click="handleTaskClick"
                @check="handleTaskCheck"
                @delete="handleTaskDelete"
                @contextmenu="handleTaskContextMenu"
              />
              <div v-if="todayTasks.length === 0" class="empty-hint">今天还没有任务，点击右上角新建</div>
            </div>
          </Transition>
        </div>
        
        <div class="task-section">
          <div class="section-header" @click="toggleSection('tomorrow')">
            <div class="section-title-wrap">
              <span class="collapse-icon" :class="{ collapsed: collapsedSections.tomorrow }">▼</span>
              <h2 class="section-title">明后天 ({{ tomorrowTasks.length }})</h2>
            </div>
          </div>
          <Transition name="collapse">
            <div v-show="!collapsedSections.tomorrow" class="task-list">
              <TaskCard
                v-for="task in tomorrowTasks"
                :key="task.id"
                :task="task"
                section="tomorrow"
                @click="handleTaskClick"
                @delete="handleTaskDelete"
                @contextmenu="handleTaskContextMenu"
              />
            </div>
          </Transition>
        </div>
        
        <div class="task-section">
          <div class="section-header" @click="toggleSection('future')">
            <div class="section-title-wrap">
              <span class="collapse-icon" :class="{ collapsed: collapsedSections.future }">▼</span>
              <h2 class="section-title">未来 ({{ futureTasks.length }})</h2>
            </div>
          </div>
          <Transition name="collapse">
            <div v-show="!collapsedSections.future" class="task-list">
              <TaskCard
                v-for="task in futureTasks"
                :key="task.id"
                :task="task"
                section="future"
                @click="handleTaskClick"
                @delete="handleTaskDelete"
                @contextmenu="handleTaskContextMenu"
              />
            </div>
          </Transition>
        </div>
        
        <div class="task-section completed-section">
          <div class="section-header" @click="toggleSection('completed')">
            <div class="section-title-wrap">
              <span class="collapse-icon" :class="{ collapsed: collapsedSections.completed }">▼</span>
              <h2 class="section-title">已完成 ({{ completedTasks.length }})</h2>
            </div>
          </div>
          <Transition name="collapse">
            <div v-show="!collapsedSections.completed" class="task-list">
              <TaskCard
                v-for="task in completedTasks"
                :key="task.id"
                :task="task"
                :record="taskStore.getTodayRecord(task.id)"
                section="completed"
                @click="handleTaskClick"
                @delete="handleTaskDelete"
                @contextmenu="handleTaskContextMenu"
              />
              <div v-if="completedTasks.length === 0" class="empty-hint">还没有完成的任务</div>
            </div>
          </Transition>
        </div>
      </template>
      
      <TaskWeeklyView 
        v-else 
        @task-click="handleTaskClick"
      />
    </div>
    
    <div v-if="showForm" class="modal-overlay" @click="showForm = false">
      <div class="modal-content task-form-modal" @click.stop>
        <TaskCreateForm
          @submit="handleCreateTask"
          @cancel="showForm = false"
        />
      </div>
    </div>
    
    <div v-if="showDetail && selectedTask" class="modal-overlay" @click="showDetail = false">
      <div class="modal-content" @click.stop>
        <TaskDetail
          :task="selectedTask"
          :record="getRecord(selectedTask.id)"
          :initial-date="selectedDate"
          @close="showDetail = false"
        />
      </div>
    </div>
    
    <div v-if="showDeleteConfirm && taskToDelete" class="modal-overlay" @click="cancelDelete">
      <div class="modal-content delete-confirm-modal" @click.stop>
        <div class="delete-confirm-content">
          <h3 class="delete-confirm-title">确认删除</h3>
          <p class="delete-confirm-text">
            确定要删除任务「{{ taskToDelete.title }}」吗？
          </p>
          <p class="delete-confirm-hint">此操作将删除该任务及其所有记录，无法恢复。</p>
          <div class="delete-confirm-actions">
            <AnimeButton type="secondary" @click="cancelDelete">取消</AnimeButton>
            <AnimeButton type="danger" @click="confirmDelete">删除</AnimeButton>
          </div>
        </div>
      </div>
    </div>
    
    <ContextMenu
      v-if="showContextMenu"
      :x="contextMenuPosition.x"
      :y="contextMenuPosition.y"
      :items="contextMenuItems"
      @click="handleMenuAction"
      @close="showContextMenu = false"
    />
    
    <div v-if="showEditModal && taskToEdit" class="modal-overlay" @click="showEditModal = false">
      <div class="modal-content" @click.stop>
        <TaskEditModal
          :task="taskToEdit"
          @close="showEditModal = false"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables' as *;
@use '@/assets/styles/mixins' as *;

.task-view {
  padding: $spacing-lg;
  max-width: 800px;
  margin: 0 auto;
}

.view-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: $spacing-xl;
  gap: $spacing-md;
}

.title-area {
  display: flex;
  flex-direction: column;
  gap: $spacing-xs;
}

.view-title {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  font-size: $font-size-xl;
  font-weight: 700;
  color: $gray-800;
  margin: 0;
}

.title-icon {
  color: $sakura;
}

.current-time {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  font-size: $font-size-sm;
  color: $gray-500;
  
  .date-text {
    font-weight: 500;
  }
  
  .weekday-text {
    color: $sakura-dark;
  }
  
  .time-text {
    color: $gray-400;
  }
}

.view-actions {
  display: flex;
  align-items: center;
  gap: $spacing-md;
}

.view-toggle {
  display: flex;
  background: rgba($gray-200, 0.5);
  border-radius: $border-radius;
  padding: 3px;
}

.toggle-btn {
  padding: 8px 16px;
  font-size: $font-size-sm;
  font-weight: 500;
  color: $gray-600;
  background: transparent;
  border: none;
  border-radius: $border-radius-sm;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    color: $gray-800;
  }
  
  &.active {
    background: white;
    color: $sakura-dark;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }
}

.task-content {
  display: flex;
  flex-direction: column;
  gap: $spacing-lg;
}

.task-section {
  @include glass-card(0.6, 16px);
  padding: $spacing-md;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  user-select: none;
  
  &:hover {
    opacity: 0.8;
  }
}

.section-title-wrap {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
}

.collapse-icon {
  font-size: 10px;
  color: $gray-400;
  transition: transform 0.2s ease;
  
  &.collapsed {
    transform: rotate(-90deg);
  }
}

.section-title {
  font-size: $font-size-lg;
  font-weight: 600;
  color: $gray-700;
  margin: 0;
}

.past-section {
  .section-title {
    color: $gray-700;
  }
  
  .past-warning {
    font-size: $font-size-xs;
    color: $danger;
    background: rgba($danger, 0.1);
    padding: 2px 10px;
    border-radius: 10px;
  }
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: $spacing-sm;
  margin-top: $spacing-md;
}

.empty-hint {
  text-align: center;
  color: $gray-400;
  font-size: $font-size-sm;
  padding: $spacing-lg 0;
}

.completed-section {
  .task-card {
    opacity: 0.7;
  }
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: $spacing-lg;
}

.modal-content {
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  padding: $spacing-lg;
}

.task-form-modal {
  max-width: 780px;
  max-height: 92vh;
  overflow-y: auto;
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.delete-confirm-modal {
  max-width: 400px;
  background: white;
  border-radius: $border-radius-lg;
  box-shadow: $shadow-lg;
}

.delete-confirm-content {
  padding: $spacing-lg;
  text-align: center;
}

.delete-confirm-title {
  font-size: $font-size-xl;
  font-weight: 600;
  color: $gray-800;
  margin: 0 0 $spacing-md;
}

.delete-confirm-text {
  font-size: $font-size-base;
  color: $gray-700;
  margin: 0 0 $spacing-sm;
}

.delete-confirm-hint {
  font-size: $font-size-sm;
  color: $gray-500;
  margin: 0 0 $spacing-lg;
}

.delete-confirm-actions {
  display: flex;
  gap: $spacing-md;
  justify-content: center;
}

.collapse-enter-active,
.collapse-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.collapse-enter-from,
.collapse-leave-to {
  opacity: 0;
  max-height: 0;
}

.collapse-enter-to,
.collapse-leave-from {
  max-height: 1000px;
}

@media (max-width: 640px) {
  .view-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .title-area {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  
  .current-time {
    margin-left: 0;
    
    .date-text {
      display: none;
    }
  }
  
  .view-actions {
    justify-content: space-between;
  }
}
</style>
