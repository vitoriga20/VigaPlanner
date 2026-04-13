# 评分维度导入功能 - 技术设计文档 v2.0

## 一、项目概述

### 1.1 功能名称
评分维度导入功能

### 1.2 功能目标
在任务创建/编辑页面的积分配置部分，新增"导入评分维度"功能，允许用户从已有任务中导入评分维度配置，避免重复输入，提高任务创建效率。

### 1.3 使用场景

**场景 1：从同类型任务导入**
- 用户之前创建了"阅读《活着》"任务（分类：知识输入），设置了评分维度：完成度、理解深度、笔记质量
- 现在创建"阅读《兄弟》"任务（分类：知识输入），可以直接导入之前的评分维度配置

**场景 2：从所有任务导入**
- 用户创建了"跑步健身"任务（分类：健康维持），设置了评分维度：完成度、坚持度
- 现在创建"每日冥想"任务（分类：自我管理），想参考"跑步健身"的维度配置，可以从所有任务中导入

**场景 3：追加维度**
- 用户已经设置了 2 个维度：完成度(0.6)、质量(0.4)
- 想再导入 1 个维度：效率(0.3)
- 选择"追加模式"，导入后维度为：完成度(0.6)、质量(0.4)、效率(0.3)
- 权重总和为 1.3，用户可以手动调整或使用"均分权重"功能

**场景 4：撤销导入**
- 用户误操作导入了错误的维度
- 点击"撤销"按钮，恢复到导入前的状态

### 1.4 目标用户
VigaPlanner 应用的所有用户

---

## 二、功能需求

### 2.1 核心需求

#### FR-1: 显示导入入口
- 在 `DimensionConfig` 组件中新增"导入维度"按钮
- 按钮位置：在"添加维度"按钮旁边
- 点击后显示下拉菜单，提供两个选项：
  - 📚 从同类型任务导入
  - 📋 从所有任务导入

#### FR-2: 任务筛选
- **从同类型任务导入**：
  - 根据**任务分类**筛选同类型任务
  - 只显示**已激活**且**包含评分维度**的任务
  - 支持搜索任务名称和维度名称
  
- **从所有任务导入**：
  - 显示所有**已激活**且**包含评分维度**的任务
  - 不限制任务分类
  - 支持搜索任务名称和维度名称

#### FR-3: 任务选择界面
- 展示可选任务列表，显示：
  - 任务名称
  - 任务分类（图标+名称）
  - 评分维度预览（维度名称、权重）
  - 创建时间
- 支持单选任务
- 支持搜索功能

#### FR-4: 导入模式选择
- 提供**两种导入模式**：
  - **替换模式**：替换当前所有维度
  - **追加模式**：追加到现有维度后面（不调整权重）
- 默认选择"替换模式"
- 用户可以在导入前选择模式

#### FR-5: 维度导入
- 导入时**生成新的维度 ID**（避免 ID 冲突）
- **替换模式**：直接替换当前维度数组
- **追加模式**：将导入的维度追加到现有维度数组后面，不调整权重
- 导入后用户可以继续编辑

#### FR-6: 撤销功能
- 导入成功后，显示"撤销"按钮（Toast 消息中）
- 点击"撤销"可以恢复到导入前的状态
- 撤销功能在以下情况下失效：
  - 用户手动修改了维度
  - 用户关闭了当前页面
  - 用户开始了新的导入操作

#### FR-7: 用户体验
- 导入成功后显示提示消息（包含撤销按钮）
- 支持取消导入操作
- 导入过程不阻塞界面

### 2.2 非功能需求

#### NFR-1: 性能
- 任务列表加载时间 < 500ms
- 导入操作即时响应
- 搜索响应时间 < 100ms

#### NFR-2: 可用性
- 界面简洁直观，符合现有设计风格
- 操作步骤不超过 4 步（选择导入方式 → 选择任务 → 选择模式 → 确认导入）

#### NFR-3: 兼容性
- 兼容移动端和桌面端
- 不影响现有功能

---

## 三、UI 设计

### 3.1 整体布局

```
┌─────────────────────────────────────────────────────┐
│  积分配置                                             │
├─────────────────────────────────────────────────────┤
│  总积分: [  10  ] 分                                  │
│                                                       │
│  评分维度                                             │
│  ┌───────────────────────────────────────────────┐  │
│  │ #1 完成度        权重: 1.00                    │  │
│  │    任务完成程度                                 │  │
│  └───────────────────────────────────────────────┘  │
│                                                       │
│  权重总计: 1.00 / 1.00  ████████████████████ 100%   │
│                                                       │
│  [均分权重]  [导入维度 ▼]  [+ 添加维度]              │
└─────────────────────────────────────────────────────┘
```

### 3.2 导入维度下拉菜单

```
┌─────────────────────────────────────────────────────┐
│  [均分权重]  [导入维度 ▼]  [+ 添加维度]              │
│                ┌────────────────────────┐           │
│                │ 📚 从同类型任务导入     │           │
│                │ 📋 从所有任务导入       │           │
│                └────────────────────────┘           │
└─────────────────────────────────────────────────────┘
```

### 3.3 任务选择弹窗（包含导入模式选择）

```
┌──────────────────────────────────────────────────────────┐
│  选择要导入的任务                                    [×]  │
├──────────────────────────────────────────────────────────┤
│  🔍 搜索任务或维度...                                     │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  ┌────────────────────────────────────────────────────┐  │
│  │ ○ 阅读《活着》                    知识输入 📚        │  │
│  │   维度: 完成度(0.4)、理解深度(0.3)、笔记质量(0.3)  │  │
│  │   创建于 2024-03-15                                │  │
│  └────────────────────────────────────────────────────┘  │
│                                                           │
│  ┌────────────────────────────────────────────────────┐  │
│  │ ○ 阅读《百年孤独》                知识输入 📚        │  │
│  │   维度: 完成度(0.5)、思考深度(0.5)                 │  │
│  │   创建于 2024-02-20                                │  │
│  └────────────────────────────────────────────────────┘  │
│                                                           │
│  ┌────────────────────────────────────────────────────┐  │
│  │ ○ 跑步健身                        健康维持 ❤️        │  │
│  │   维度: 完成度(0.6)、坚持度(0.4)                   │  │
│  │   创建于 2024-01-10                                │  │
│  └────────────────────────────────────────────────────┘  │
│                                                           │
├──────────────────────────────────────────────────────────┤
│  导入模式:  ◉ 替换现有维度    ○ 追加到现有维度           │
├──────────────────────────────────────────────────────────┤
│                              [取消]  [导入选中任务]       │
└──────────────────────────────────────────────────────────┘
```

### 3.4 导入成功提示（包含撤销按钮）

```
┌─────────────────────────────────────────────────┐
│  ✓ 成功导入 3 个评分维度                         │
│    来自任务"阅读《活着》"                        │
│                                    [撤销]        │
└─────────────────────────────────────────────────┘
```

### 3.5 空状态（同类型任务）

```
┌──────────────────────────────────────────────────────────┐
│  选择要导入的任务                                    [×]  │
├──────────────────────────────────────────────────────────┤
│                                                           │
│                    📭                                     │
│                                                           │
│              暂无同类型任务                                │
│         可以尝试从所有任务中导入                           │
│                                                           │
│                                                           │
├──────────────────────────────────────────────────────────┤
│                                            [关闭]         │
└──────────────────────────────────────────────────────────┘
```

### 3.6 空状态（所有任务）

```
┌──────────────────────────────────────────────────────────┐
│  选择要导入的任务                                    [×]  │
├──────────────────────────────────────────────────────────┤
│                                                           │
│                    📭                                     │
│                                                           │
│              暂无可导入的任务                              │
│         请先创建任务并设置评分维度                          │
│                                                           │
│                                                           │
├──────────────────────────────────────────────────────────┤
│                                            [关闭]         │
└──────────────────────────────────────────────────────────┘
```

---

## 四、数据流设计

### 4.1 数据流图

```
┌─────────────┐
│ 用户点击    │
│ "导入维度"  │
└──────┬──────┘
       │
       ▼
┌─────────────────────────┐
│ 选择导入方式             │
│ - 从同类型任务导入       │
│ - 从所有任务导入         │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 触发任务筛选逻辑         │
│ - 从 TaskStore 获取任务  │
│ - 根据方式筛选任务       │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 显示任务选择弹窗         │
│ - 展示可选任务列表       │
│ - 支持搜索和选择         │
│ - 选择导入模式           │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 用户选择任务并确认       │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 保存当前状态到历史记录   │
│ - 深拷贝当前维度数组     │
│ - 保存到撤销栈           │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 导入评分维度             │
│ - 深拷贝维度数组         │
│ - 生成新的维度 ID        │
│ - 根据模式处理维度       │
│   - 替换：直接替换       │
│   - 追加：追加到末尾     │
│ - 更新 v-model 值        │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 显示成功提示             │
│ - Toast 消息             │
│ - 包含撤销按钮           │
│ - 关闭弹窗               │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 用户点击"撤销"           │
│ - 从撤销栈恢复状态       │
│ - 显示撤销成功提示       │
└─────────────────────────┘
```

### 4.2 数据模型

```typescript
// 选中的任务信息（用于展示）
interface TaskForImport {
  id: string
  title: string
  category: string
  categoryName: string
  categoryIcon: string
  evaluationDimensions: EvaluationDimension[]
  createdAt: string
}

// 导入操作参数
interface ImportDimensionsParams {
  taskId: string
  mode: 'replace' | 'append'  // 替换或追加
}

// 导入方式
type ImportSource = 'same-category' | 'all'

// 撤销历史记录
interface DimensionHistory {
  timestamp: number
  dimensions: EvaluationDimension[]
  action: 'import' | 'manual_edit'
}
```

---

## 五、技术实现方案

### 5.1 组件设计

#### 5.1.1 新增组件

**DimensionImportModal.vue** - 任务选择弹窗组件

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Task, EvaluationDimension, TaskCategory } from '@/types'
import { generateUUID } from '@/utils/uuid'

const props = defineProps<{
  visible: boolean
  importSource: ImportSource
  currentCategory: string
  tasks: Task[]
  categories: TaskCategory[]
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'import': [dimensions: EvaluationDimension[], sourceTask: Task, mode: 'replace' | 'append']
}>()

const searchQuery = ref('')
const selectedTaskId = ref<string | null>(null)
const importMode = ref<'replace' | 'append'>('replace')

const filteredTasks = computed(() => {
  let tasks = props.tasks.filter(task => 
    task.isActive &&
    task.evaluationDimensions &&
    task.evaluationDimensions.length > 0
  )
  
  // 如果是"从同类型任务导入"，则按分类筛选
  if (props.importSource === 'same-category') {
    tasks = tasks.filter(task => task.category === props.currentCategory)
  }
  
  // 搜索过滤（支持任务名称和维度名称）
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    tasks = tasks.filter(task => 
      task.title.toLowerCase().includes(query) ||
      task.evaluationDimensions.some(dim => 
        dim.name.toLowerCase().includes(query) ||
        (dim.description && dim.description.toLowerCase().includes(query))
      )
    )
  }
  
  // 按创建时间倒序排序
  return tasks.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
})

const selectedTask = computed(() => 
  props.tasks.find(t => t.id === selectedTaskId.value)
)

function handleImport() {
  if (!selectedTask.value) return
  
  const dimensions = selectedTask.value.evaluationDimensions.map(dim => ({
    ...dim,
    id: generateUUID()
  }))
  
  emit('import', dimensions, selectedTask.value, importMode.value)
  emit('update:visible', false)
  
  // 重置状态
  selectedTaskId.value = null
  searchQuery.value = ''
  importMode.value = 'replace'
}

function handleClose() {
  emit('update:visible', false)
  selectedTaskId.value = null
  searchQuery.value = ''
  importMode.value = 'replace'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="visible" class="modal-overlay" @click.self="handleClose">
        <div class="modal-container">
          <div class="modal-header">
            <h3>选择要导入的任务</h3>
            <button class="close-btn" @click="handleClose">×</button>
          </div>
          
          <div class="modal-body">
            <input 
              v-model="searchQuery" 
              placeholder="搜索任务或维度..."
              class="search-input"
            />
            
            <div class="task-list">
              <div 
                v-for="task in filteredTasks" 
                :key="task.id"
                class="task-card"
                :class="{ selected: selectedTaskId === task.id }"
                @click="selectedTaskId = task.id"
              >
                <div class="task-header">
                  <div class="task-title">{{ task.title }}</div>
                  <div class="task-category">
                    {{ getCategoryIcon(task.category) }} {{ getCategoryName(task.category) }}
                  </div>
                </div>
                <div class="task-dimensions">
                  维度: {{ task.evaluationDimensions.map(d => `${d.name}(${d.weight})`).join('、') }}
                </div>
                <div class="task-meta">
                  创建于 {{ formatDate(task.createdAt) }}
                </div>
              </div>
              
              <div v-if="filteredTasks.length === 0" class="empty-state">
                <div class="empty-icon">📭</div>
                <div class="empty-text">
                  {{ importSource === 'same-category' ? '暂无同类型任务' : '暂无可导入的任务' }}
                </div>
                <div class="empty-hint">
                  {{ importSource === 'same-category' ? '可以尝试从所有任务中导入' : '请先创建任务并设置评分维度' }}
                </div>
              </div>
            </div>
          </div>
          
          <div class="import-mode-selector">
            <label class="mode-label">导入模式:</label>
            <label class="mode-option">
              <input type="radio" v-model="importMode" value="replace" />
              <span>替换现有维度</span>
            </label>
            <label class="mode-option">
              <input type="radio" v-model="importMode" value="append" />
              <span>追加到现有维度</span>
            </label>
          </div>
          
          <div class="modal-footer">
            <button class="btn-cancel" @click="handleClose">取消</button>
            <button 
              class="btn-confirm" 
              :disabled="!selectedTaskId" 
              @click="handleImport"
            >
              导入选中任务
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
```

#### 5.1.2 修改现有组件

**DimensionConfig.vue** - 添加导入功能和撤销功能

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { EvaluationDimension, Task, TaskCategory } from '@/types'
import DimensionImportModal from './DimensionImportModal.vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  modelValue: EvaluationDimension[]
  currentCategory?: string
  tasks?: Task[]
  categories?: TaskCategory[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: EvaluationDimension[]]
}>()

const dimensions = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const showImportModal = ref(false)
const importSource = ref<'same-category' | 'all'>('same-category')
const showImportDropdown = ref(false)

// 撤销历史记录
const undoStack = ref<DimensionHistory[]>([])
const MAX_UNDO_STEPS = 10

// 保存当前状态到撤销栈
function saveToUndoStack() {
  undoStack.value.push({
    timestamp: Date.now(),
    dimensions: JSON.parse(JSON.stringify(dimensions.value)),
    action: 'import'
  })
  
  // 限制撤销栈大小
  if (undoStack.value.length > MAX_UNDO_STEPS) {
    undoStack.value.shift()
  }
}

// 撤销操作
function undo() {
  if (undoStack.value.length === 0) return
  
  const lastState = undoStack.value.pop()
  if (lastState) {
    dimensions.value = lastState.dimensions
    ElMessage.success('已撤销导入操作')
  }
}

// 导入维度
function handleImport(
  importedDimensions: EvaluationDimension[], 
  sourceTask: Task, 
  mode: 'replace' | 'append'
) {
  // 保存当前状态到撤销栈
  saveToUndoStack()
  
  // 根据模式处理维度
  if (mode === 'replace') {
    dimensions.value = importedDimensions
  } else {
    // 追加模式：直接追加，不调整权重
    dimensions.value = [...dimensions.value, ...importedDimensions]
  }
  
  // 显示成功提示（包含撤销按钮）
  ElMessage({
    message: `成功导入 ${importedDimensions.length} 个评分维度，来自任务"${sourceTask.title}"`,
    type: 'success',
    duration: 5000,
    showClose: true,
    customClass: 'import-success-message'
  })
  
  // 显示撤销按钮（通过自定义组件实现）
  showUndoButton()
}

function showUndoButton() {
  // 创建一个自定义的 Toast，包含撤销按钮
  // 这里可以使用 Element Plus 的自定义组件功能
  // 或者使用一个固定位置的撤销按钮
}

function openImportModal(source: 'same-category' | 'all') {
  importSource.value = source
  showImportModal.value = true
  showImportDropdown.value = false
}

// 其他现有函数...
function addDimension() {
  // 现有逻辑
}

function removeDimension(index: number) {
  // 现有逻辑
}

function autoDistributeWeight() {
  // 现有逻辑
}
</script>

<template>
  <div class="dimension-config">
    <!-- 现有维度列表 -->
    <div class="dimension-list">
      <TransitionGroup name="dimension" tag="div" class="list-inner">
        <div
          v-for="(dim, index) in dimensions"
          :key="dim.id"
          class="dimension-item"
        >
          <!-- 维度编辑表单 -->
        </div>
      </TransitionGroup>
    </div>

    <div class="dimension-footer">
      <div class="weight-status">
        <!-- 权重状态显示 -->
      </div>
      
      <div class="action-bar">
        <button class="auto-btn" @click="autoDistributeWeight">
          均分权重
        </button>
        
        <div class="import-dropdown">
          <button 
            class="import-btn" 
            @click="showImportDropdown = !showImportDropdown"
          >
            📥 导入维度 ▼
          </button>
          
          <Transition name="dropdown">
            <div v-if="showImportDropdown" class="dropdown-menu">
              <button 
                class="dropdown-item"
                @click="openImportModal('same-category')"
              >
                📚 从同类型任务导入
              </button>
              <button 
                class="dropdown-item"
                @click="openImportModal('all')"
              >
                📋 从所有任务导入
              </button>
            </div>
          </Transition>
        </div>
        
        <button class="add-btn" @click="addDimension">
          <span class="plus">+</span> 添加维度
        </button>
      </div>
    </div>

    <DimensionImportModal
      v-model:visible="showImportModal"
      :import-source="importSource"
      :current-category="currentCategory || ''"
      :tasks="tasks || []"
      :categories="categories || []"
      @import="handleImport"
    />
  </div>
</template>
```

**TaskCreateForm.vue** - 传递必要 props

```vue
<script setup lang="ts">
import { useTaskStore } from '@/stores/task'

const taskStore = useTaskStore()
</script>

<template>
  <DimensionConfig 
    v-model="evaluationDimensions"
    :current-category="form.category"
    :tasks="taskStore.tasks"
    :categories="allCategories"
  />
</template>
```

### 5.2 关键函数实现

#### 5.2.1 维度导入函数（支持两种模式）

```typescript
function importDimensions(
  sourceDimensions: EvaluationDimension[],
  mode: 'replace' | 'append'
): EvaluationDimension[] {
  // 生成新的维度 ID
  const newDimensions = sourceDimensions.map(dim => ({
    ...dim,
    id: generateUUID()
  }))
  
  if (mode === 'replace') {
    // 替换模式：直接替换
    return newDimensions
  } else {
    // 追加模式：追加到现有维度后面，不调整权重
    return [...dimensions.value, ...newDimensions]
  }
}
```

#### 5.2.2 任务筛选函数（支持两种来源）

```typescript
function filterTasksForImport(
  tasks: Task[],
  importSource: 'same-category' | 'all',
  currentCategory?: string
): Task[] {
  let filtered = tasks.filter(task => 
    task.isActive &&
    task.evaluationDimensions &&
    task.evaluationDimensions.length > 0
  )
  
  // 如果是"从同类型任务导入"，则按分类筛选
  if (importSource === 'same-category' && currentCategory) {
    filtered = filtered.filter(task => task.category === currentCategory)
  }
  
  return filtered
}
```

#### 5.2.3 撤销功能实现

```typescript
// 撤销栈
const undoStack = ref<DimensionHistory[]>([])
const MAX_UNDO_STEPS = 10

// 保存当前状态
function saveToUndoStack() {
  undoStack.value.push({
    timestamp: Date.now(),
    dimensions: JSON.parse(JSON.stringify(dimensions.value)),
    action: 'import'
  })
  
  // 限制撤销栈大小
  if (undoStack.value.length > MAX_UNDO_STEPS) {
    undoStack.value.shift()
  }
}

// 撤销操作
function undo() {
  if (undoStack.value.length === 0) {
    ElMessage.warning('没有可撤销的操作')
    return
  }
  
  const lastState = undoStack.value.pop()
  if (lastState) {
    dimensions.value = lastState.dimensions
    ElMessage.success('已撤销导入操作')
  }
}

// 清空撤销栈（在用户手动修改维度时）
function clearUndoStack() {
  undoStack.value = []
}
```

### 5.3 样式设计

```scss
.import-dropdown {
  position: relative;
  display: inline-block;
}

.import-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  background: rgba($ai-light, 0.25);
  border: 1.5px solid rgba($ai, 0.3);
  border-radius: $border-radius-sm;
  color: $ai-dark;
  font-size: $font-size-xs;
  font-weight: 500;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($ai-light, 0.4);
    transform: translateY(-1px);
  }
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: white;
  border: 1px solid rgba($gray-200, 0.8);
  border-radius: $border-radius-sm;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  z-index: 100;
  min-width: 180px;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  background: none;
  border: none;
  text-align: left;
  font-size: $font-size-sm;
  color: $gray-700;
  cursor: pointer;
  transition: $transition-fast;
  
  &:hover {
    background: rgba($sakura-light, 0.15);
  }
}

.import-mode-selector {
  display: flex;
  align-items: center;
  gap: $spacing-md;
  padding: $spacing-md;
  background: rgba($gray-50, 0.5);
  border-top: 1px solid rgba($gray-200, 0.6);
  
  .mode-label {
    font-size: $font-size-sm;
    font-weight: 600;
    color: $gray-600;
  }
  
  .mode-option {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: $font-size-sm;
    color: $gray-700;
    cursor: pointer;
    
    input[type="radio"] {
      cursor: pointer;
    }
  }
}

// 下拉菜单动画
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
```

---

## 六、API 设计

### 6.1 是否需要新增 API？

**答案：不需要**

原因：
1. 任务列表已在 `TaskStore` 中维护
2. 评分维度数据包含在任务对象中
3. 导入操作是纯前端逻辑，无需后端支持
4. 撤销功能使用前端状态管理，无需持久化

### 6.2 数据来源

- **任务列表**：`taskStore.tasks`（已通过 `taskApi.getTasks()` 获取）
- **分类信息**：`TaskCreateForm` 中的 `allCategories`
- **当前分类**：`form.category`

---

## 七、开发阶段规划

### Phase 1: 基础功能开发（优先级：高）

**任务清单：**
- [ ] 创建 `DimensionImportModal.vue` 组件
- [ ] 在 `DimensionConfig.vue` 中添加"导入维度"下拉菜单
- [ ] 实现两种导入方式（同类型/所有任务）
- [ ] 实现任务筛选逻辑
- [ ] 实现维度导入功能（替换和追加模式）
- [ ] 添加成功提示

**预计时间：** 3-4 小时

### Phase 2: 撤销功能开发（优先级：高）

**任务清单：**
- [ ] 实现撤销栈数据结构
- [ ] 实现保存状态到撤销栈
- [ ] 实现撤销操作
- [ ] 在成功提示中添加撤销按钮
- [ ] 测试撤销功能

**预计时间：** 1-2 小时

### Phase 3: 用户体验优化（优先级：中）

**任务清单：**
- [ ] 添加搜索功能（支持任务名称和维度名称）
- [ ] 优化弹窗样式和动画
- [ ] 添加空状态提示
- [ ] 添加加载状态（如果任务列表很大）
- [ ] 移动端适配

**预计时间：** 2-3 小时

### Phase 4: 高级功能（优先级：低）

**任务清单：**
- [ ] 支持预览维度详情
- [ ] 支持维度名称冲突检测
- [ ] 添加导入历史记录（可选）
- [ ] 性能优化（虚拟滚动）

**预计时间：** 2-3 小时

---

## 八、风险与应对

### 8.1 技术风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|----------|
| 任务列表过大导致性能问题 | 中 | 低 | 添加虚拟滚动或分页 |
| 维度 ID 冲突 | 高 | 低 | 导入时生成新 ID |
| 用户导入错误任务 | 低 | 中 | 提供撤销功能 |
| 撤销栈内存占用过大 | 低 | 低 | 限制撤销步数（最多 10 步） |

### 8.2 用户体验风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|----------|
| 用户不理解"同类型任务"概念 | 中 | 低 | 提供两种导入方式，用户可以自由选择 |
| 导入后权重总和不为 1 | 低 | 高 | 提供"均分权重"功能，用户可以手动调整 |
| 用户误操作覆盖现有维度 | 高 | 中 | 提供撤销功能，默认选择"替换模式" |
| 追加模式导致维度过多 | 低 | 中 | 提示用户当前维度数量 |

---

## 九、测试计划

### 9.1 单元测试

```typescript
describe('DimensionImportModal', () => {
  it('should filter tasks by category when importSource is same-category', () => {
    // 测试同类型任务筛选
  })
  
  it('should show all tasks when importSource is all', () => {
    // 测试所有任务筛选
  })
  
  it('should generate new IDs for imported dimensions', () => {
    // 测试 ID 生成
  })
  
  it('should support both replace and append modes', () => {
    // 测试两种导入模式
  })
  
  it('should search by task name and dimension name', () => {
    // 测试搜索功能
  })
})

describe('DimensionConfig - Undo Feature', () => {
  it('should save state to undo stack before import', () => {
    // 测试保存状态
  })
  
  it('should restore previous state when undo is called', () => {
    // 测试撤销功能
  })
  
  it('should limit undo stack size to 10', () => {
    // 测试撤销栈大小限制
  })
})
```

### 9.2 集成测试

- 测试从任务选择到维度导入的完整流程
- 测试两种导入方式的切换
- 测试两种导入模式的切换
- 测试撤销功能的完整流程
- 测试与 `TaskCreateForm` 的集成
- 测试与 `TaskEditModal` 的集成

### 9.3 手动测试清单

- [ ] 从同类型任务导入（替换模式）
- [ ] 从同类型任务导入（追加模式）
- [ ] 从所有任务导入（替换模式）
- [ ] 从所有任务导入（追加模式）
- [ ] 导入后撤销
- [ ] 导入后手动修改维度
- [ ] 导入后使用"均分权重"功能
- [ ] 搜索功能（任务名称）
- [ ] 搜索功能（维度名称）
- [ ] 无同类型任务时的空状态
- [ ] 无所有任务时的空状态
- [ ] 移动端显示

---

## 十、未来扩展

### 10.1 维度模板功能

用户可以保存常用的评分维度配置为模板，方便快速应用。

### 10.2 维度推荐功能

基于 AI 分析任务类型，推荐合适的评分维度配置。

### 10.3 维度分享功能

用户可以分享自己的评分维度配置给其他用户。

### 10.4 维度冲突检测

导入时检测维度名称冲突，提供合并或重命名选项。

---

**文档版本**：v2.0  
**创建时间**：2026-04-12  
**最后更新**：2026-04-12  
**作者**：AI Assistant

## 更新日志

### v2.0 (2026-04-12)
**重大更新：**
- ✅ 新增两种导入方式：从同类型任务导入、从所有任务导入
- ✅ 新增两种导入模式：替换模式、追加模式
- ✅ 追加模式不自动调整权重，保持原始权重值
- ✅ 新增撤销功能，支持撤销最近的导入操作
- ✅ 优化搜索功能，支持搜索任务名称和维度名称
- ✅ 优化空状态提示，区分不同的空状态原因
- ✅ 更新 UI 设计，添加导入模式选择器
- ✅ 更新数据流设计，添加撤销流程
- ✅ 更新技术实现方案，提供完整的代码示例
- ✅ 更新开发阶段规划，调整优先级

### v1.0 (2026-04-12)
- 初始版本
- 完成功能需求分析
- 完成 UI 设计
- 完成技术方案设计
