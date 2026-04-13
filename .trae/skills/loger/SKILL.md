---
name: "loger"
description: "生成更新日志条目。Invoke when user wants to add changelog entry."
---

# Loger

快速生成更新日志条目。

## When to Invoke

- 用户要求更新 changelog
- 用户要求记录版本变更
- 用户要求添加更新日志

## How to Use

### Step 1: 收集信息

询问用户：
- 版本号
- 主要变更内容

### Step 2: 生成格式

```markdown
### vX.X (YYYY-MM-DD)

**简要描述**

- 分类：
  - 具体变更项
```

### Step 3: 追加到文件

1. 读取目标 changelog 文件
2. 在更新日志章节顶部追加新条目
3. 验证格式正确

## Example

**Input**: 版本v2.5，前端任务功能完成

**Output**:
```markdown
### v2.5 (2026-04-04)

**前端任务功能基本完成**

- 任务模块：
  - 实现任务列表视图与周视图规划
  - 实现任务创建/编辑/删除功能
  - 实现维度评分与积分计算
  - 实现三种任务类型积分规则（连续型/打卡型/混合型）
  - 禁止未来日期评分
```

## Checklist

- [ ] 确认版本号和日期
- [ ] 按分类组织变更项
- [ ] 追加到正确位置
