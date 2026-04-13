# 评分维度导入功能 - 技术设计文档

## 一、项目概述

### 1.1 功能名称
评分维度导入功能

### 1.2 功能目标
在任务创建/编辑页面的积分配置部分，新增"从同类型任务导入评分维度"功能，允许用户从已有的同类型任务中导入评分维度配置，避免重复输入。

### 1.3 使用场景
用户创建新任务时，如果该任务与已有任务属于同一类型（如都是"阅读"类任务），可以直接导入之前任务的评分维度配置，提高创建效率。

**典型场景：**
- 用户之前创建了"阅读《活着》"任务，设置了评分维度：完成度、理解深度、笔记质量
- 现在创建"阅读《兄弟》"任务时，可以直接导入之前的评分维度配置
- 导入后可以进一步调整权重或修改维度

### 1.4 目标用户
VigaPlanner 应用的所有用户

---

## 二、功能需求

### 2.1 核心需求

#### FR-1: 显示导入入口
- 在 `DimensionConfig` 组件中新增"导入维度"按钮
- 按钮位置：在"添加维度"按钮旁边，或作为下拉菜单选项

#### FR-2: 任务筛选
- 根据**任务分类**筛选同类型任务
- 只显示**已激活**且**包含评分维度**的任务
- 支持搜索任务名称（可选）

#### FR-3: 任务选择界面
- 展示可选任务列表，显示：
  - 任务名称
  - 任务分类（图标+名称）
  - 评分维度预览（维度名称、权重）
  - 创建时间（可选）
- 支持单选任务

#### FR-4: 维度导入
- 导入时**生成新的维度 ID**（避免 ID 冲突）
- 导入后**替换当前所有维度**（或追加，待确认）
- 导入后用户可以继续编辑

#### FR-5: 用户体验
- 导入成功后显示提示消息
- 支持取消导入操作
- 导入过程不阻塞界面

### 2.2 非功能需求

#### NFR-1: 性能
- 任务列表加载时间 < 500ms
- 导入操作即时响应

#### NFR-2: 可用性
- 界面简洁直观，符合现有设计风格
- 操作步骤不超过 3 步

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

### 3.3 任务选择弹窗

```
┌──────────────────────────────────────────────────────────┐
│  选择要导入的任务                                    [×]  │
├──────────────────────────────────────────────────────────┤
│  🔍 搜索任务...                                           │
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
│  │ ○ 阅读《围城》                    知识输入 📚        │  │
│  │   维度: 完成度(1.0)                                │  │
│  │   创建于 2024-01-10                                │  │
│  └────────────────────────────────────────────────────┘  │
│                                                           │
├──────────────────────────────────────────────────────────┤
│                              [取消]  [导入选中任务]       │
└──────────────────────────────────────────────────────────┘
```

### 3.4 导入成功提示

```
┌─────────────────────────────────────┐
│  ✓ 成功导入 3 个评分维度             │
│    来自任务"阅读《活着》"            │
└─────────────────────────────────────┘
```

### 3.5 空状态

```
┌──────────────────────────────────────────────────────────┐
│  选择要导入的任务                                    [×]  │
├──────────────────────────────────────────────────────────┤
│                                                           │
│                    📭                                     │
│                                                           │
│              暂无同类型任务                                │
│         请先创建其他任务并设置评分维度                      │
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
│ 触发任务筛选逻辑         │
│ - 获取当前任务分类       │
│ - 从 TaskStore 获取任务  │
│ - 筛选同类型任务         │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 显示任务选择弹窗         │
│ - 展示可选任务列表       │
│ - 支持搜索和选择         │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 用户选择任务并确认       │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 导入评分维度             │
│ - 深拷贝维度数组         │
│ - 生成新的维度 ID        │
│ - 更新 v-model 值        │
└──────┬──────────────────┘
       │
       ▼
┌─────────────────────────┐
│ 显示成功提示             │
│ - Toast 消息             │
│ - 关闭弹窗               │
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
  replace: boolean // true: 替换现有维度; false: 追加到现有维度
}
```

---

## 五、技术实现方案

### 5.1 组件设计

#### 5.1.1 新增组件

**DimensionImportModal.vue** - 任务选择弹窗组件

```vue
<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Task, EvaluationDimension, TaskCategory } from '@/types'

const props = defineProps<{
  visible: boolean
  currentCategory: string
  tasks: Task[]
  categories: TaskCategory[]
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'import': [dimensions: EvaluationDimension[], sourceTask: Task]
}>()

const searchQuery = ref('')
const selectedTaskId = ref<string | null>(null)

const filteredTasks = computed(() => {
  return props.tasks
    .filter(task => 
      task.isActive &&
      task.category === props.currentCategory &&
      task.evaluationDimensions &&
      task.evaluationDimensions.length > 0 &&
      task.title.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
    .sort((a, b) => 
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
  emit('import', dimensions, selectedTask.value)
  emit('update:visible', false)
}

function handleClose() {
  emit('update:visible', false)
  selectedTaskId.value = null
  searchQuery.value = ''
}
</script>
```

#### 5.1.2 修改现有组件

**DimensionConfig.vue** - 添加导入功能

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { EvaluationDimension, Task, TaskCategory } from '@/types'
import DimensionImportModal from './DimensionImportModal.vue'

const props = defineProps<{
  modelValue: EvaluationDimension[]
  currentCategory?: string
  tasks?: Task[]
  categories?: TaskCategory[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: EvaluationDimension[]]
}>()

const showImportModal = ref(false)

function handleImport(dimensions: EvaluationDimension[], sourceTask: Task) {
  emit('update:modelValue', dimensions)
}
</script>

<template>
  <div class="dimension-config">
    <!-- 现有维度列表 -->
    
    <div class="dimension-footer">
      <!-- 权重状态显示 -->
      
      <div class="action-bar">
        <button class="auto-btn" @click="autoDistributeWeight">
          均分权重
        </button>
        <button 
          class="import-btn" 
          @click="showImportModal = true"
          :disabled="!currentCategory"
        >
          📥 导入维度
        </button>
        <button class="add-btn" @click="addDimension">
          <span class="plus">+</span> 添加维度
        </button>
      </div>
    </div>

    <DimensionImportModal
      v-model:visible="showImportModal"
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
// 现有代码...

import { useTaskStore } from '@/stores/task'

const taskStore = useTaskStore()

// 将 taskStore.tasks 和 categories 传递给 DimensionConfig
</script>

<template>
  <!-- 现有代码 -->
  
  <DimensionConfig 
    v-model="evaluationDimensions"
    :current-category="form.category"
    :tasks="taskStore.tasks"
    :categories="allCategories"
  />
</template>
```

### 5.2 关键函数实现

#### 5.2.1 维度导入函数

```typescript
function importDimensions(
  sourceDimensions: EvaluationDimension[],
  replace: boolean = true
): EvaluationDimension[] {
  const newDimensions = sourceDimensions.map(dim => ({
    ...dim,
    id: generateUUID()
  }))
  
  if (replace) {
    return newDimensions
  } else {
    return [...dimensions.value, ...newDimensions]
  }
}
```

#### 5.2.2 任务筛选函数

```typescript
function filterTasksForImport(
  tasks: Task[],
  currentCategory: string
): Task[] {
  return tasks.filter(task => 
    task.isActive &&
    task.category === currentCategory &&
    task.evaluationDimensions &&
    task.evaluationDimensions.length > 0
  )
}
```

### 5.3 样式设计

```scss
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
  
  &:hover:not(:disabled) {
    background: rgba($ai-light, 0.4);
    transform: translateY(-1px);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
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

### 6.2 数据来源

- **任务列表**：`taskStore.tasks`（已通过 `taskApi.getTasks()` 获取）
- **分类信息**：`TaskCreateForm` 中的 `allCategories`
- **当前分类**：`form.category`

---

## 七、开发阶段规划

### Phase 1: 基础功能开发（优先级：高）

**任务清单：**
- [ ] 创建 `DimensionImportModal.vue` 组件
- [ ] 在 `DimensionConfig.vue` 中添加"导入维度"按钮
- [ ] 实现任务筛选逻辑
- [ ] 实现维度导入功能（替换模式）
- [ ] 添加成功提示

**预计时间：** 2-3 小时

### Phase 2: 用户体验优化（优先级：中）

**任务清单：**
- [ ] 添加搜索功能
- [ ] 优化弹窗样式和动画
- [ ] 添加空状态提示
- [ ] 添加加载状态（如果任务列表很大）
- [ ] 移动端适配

**预计时间：** 1-2 小时

### Phase 3: 高级功能（优先级：低）

**任务清单：**
- [ ] 支持追加模式（而非仅替换）
- [ ] 支持从所有任务导入（不限分类）
- [ ] 支持预览维度详情
- [ ] 添加导入历史记录（可选）

**预计时间：** 2-3 小时

---

## 八、风险与应对

### 8.1 技术风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|----------|
| 任务列表过大导致性能问题 | 中 | 低 | 添加虚拟滚动或分页 |
| 维度 ID 冲突 | 高 | 低 | 导入时生成新 ID |
| 用户导入错误任务 | 低 | 中 | 添加确认提示和撤销功能 |

### 8.2 用户体验风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|----------|
| 用户不理解"同类型任务"概念 | 中 | 中 | 添加帮助提示和示例 |
| 导入后权重总和不为 1 | 低 | 高 | 导入后自动检查并提示 |
| 用户误操作覆盖现有维度 | 高 | 中 | 添加确认对话框 |

---

## 九、测试计划

### 9.1 单元测试

```typescript
describe('DimensionImportModal', () => {
  it('should filter tasks by category', () => {
    // 测试任务筛选逻辑
  })
  
  it('should generate new IDs for imported dimensions', () => {
    // 测试 ID 生成
  })
  
  it('should emit import event with correct dimensions', () => {
    // 测试导入事件
  })
})
```

### 9.2 集成测试

- 测试从任务选择到维度导入的完整流程
- 测试与 `TaskCreateForm` 的集成
- 测试与 `TaskEditModal` 的集成

### 9.3 手动测试清单

- [ ] 创建新任务时导入维度
- [ ] 编辑任务时导入维度
- [ ] 导入后修改维度
- [ ] 导入后权重验证
- [ ] 无同类型任务时的空状态
- [ ] 搜索功能
- [ ] 移动端显示

---

## 十、未来扩展

### 10.1 维度模板功能

用户可以保存常用的评分维度配置为模板，方便快速应用。

### 10.2 维度推荐功能

基于 AI 分析任务类型，推荐合适的评分维度配置。

### 10.3 维度分享功能

用户可以分享自己的评分维度配置给其他用户。

---

**文档版本**：v1.0  
**创建时间**：2026-04-12  
**最后更新**：2026-04-12  
**作者**：AI Assistant

## 更新日志

### v1.0 (2026-04-12)
- 初始版本
- 完成功能需求分析
- 完成 UI 设计
- 完成技术方案设计
