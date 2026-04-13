# 禁止提前打分功能

## 需求
不允许给未来的日期打分，只能给今天及之前的日期打分

## 修改方案

### TaskDetail.vue

1. 判断选中日期是否为未来日期
2. 如果是未来日期，显示提示信息，禁止评分
3. 只允许对今天及过去的日期进行评分

### 实现逻辑

```typescript
const isFutureDate = computed(() => {
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  return selectedDate.value > today
})
```

模板中：
- 如果是未来日期，显示"无法给未来日期打分"提示
- 隐藏评分滑块和保存按钮

## 修改文件
- src/components/task/TaskDetail.vue
