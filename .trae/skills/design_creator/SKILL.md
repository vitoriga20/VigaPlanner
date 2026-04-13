---
name: "design_creator"
description: "Creates and iteratively refines technical design documents for software projects. Invoke when user wants to create design docs, plan project architecture, or document feature requirements."
---

# Design Creator

This skill helps create comprehensive technical design documents for software projects through iterative refinement.

## When to Use

Invoke this skill when:
- User wants to create a new design document
- User needs to update existing design specifications
- User asks about project architecture planning
- User wants to document feature requirements
- User needs to iterate on design decisions
- User asks about database schema design
- User wants to plan API endpoints

## Document Structure

A complete technical design document includes:

### 1. Project Overview
- Project name and description
- Project goals and objectives
- Target platforms (Web, iOS, Android, etc.)
- Target users

### 2. Technical Architecture
- Overall architecture diagram (ASCII art)
- Technology stack decisions
- Frontend/Backend structure

### 3. Database Design
- Data models with TypeScript interfaces
- Table/collection schemas
- Relationships between entities

### 4. API Design
- RESTful endpoints
- Request/Response formats
- Authentication methods

### 5. Feature Modules
- UI wireframes (ASCII art)
- User interactions
- Data flow

### 6. Development Phases
- Task breakdown
- Priority ordering
- Timeline estimates

### 7. Deployment
- Environment setup
- Hosting decisions
- CI/CD considerations

### 8. Risk Assessment
- Potential issues
- Mitigation strategies

## Iteration Process

### Step 1: Initial Requirements Gathering
```
Ask user for:
1. Core functionality (What does the app do?)
2. Target platforms (Web? Mobile? Desktop?)
3. Target users (Personal? Team? Enterprise?)
4. Key features (Must-have vs nice-to-have)
```

### Step 2: Create Base Document
```
Generate initial structure:
1. Project overview section
2. Basic architecture diagram
3. Core data models
4. Main API endpoints
5. Primary UI screens
```

### Step 3: Iterative Refinement
```
For each user update:
1. Read current document fully
2. Identify affected sections
3. Update specific content
4. Add new sections if needed
5. Increment version number
6. Update changelog
```

### Step 4: Validation
```
Before finalizing:
1. Check all requirements addressed
2. Verify data model consistency
3. Ensure API coverage
4. Review UI completeness
```

## Best Practices

### Document Writing
1. **Use ASCII diagrams** for UI wireframes and architecture
2. **Use tables** for structured data (API endpoints, database fields)
3. **Use code blocks** for data models and configuration
4. **Keep sections modular** for easy updates
5. **Track versions** with update logs

### Requirement Collection
1. **Start broad, then narrow** - Overview first, details later
2. **Ask clarifying questions** - Confirm, don't assume
3. **Document decisions** - Record rationale
4. **Iterate incrementally** - Small, focused updates

### UI Design Documentation
1. **Show visual structure** - ASCII wireframes
2. **Include interaction states** - Default, hover, selected
3. **Document data displayed** - Fields and formats
4. **Describe user flows** - Step by step

## Example Session Flow

```
User: "I want to create a task management app"

AI Actions:
1. Ask about core features (tasks, deadlines, reminders?)
2. Ask about platforms (web, mobile?)
3. Ask about users (personal, team?)

Create initial document:
- Project overview
- Basic architecture
- Core data models
- Main features

User: "Add calendar view and recurring tasks"

AI Actions:
1. Read current document
2. Add calendar view UI design
3. Add recurring task data model
4. Update API endpoints
5. Increment version
6. Update changelog
```

## Document Template

```markdown
# [Project Name] 技术设计文档

## 一、项目概述
### 1.1 项目名称
### 1.2 项目目标
### 1.3 目标平台
### 1.4 目标用户

## 二、技术架构
### 2.1 整体架构图
### 2.2 技术选型详情

## 三、数据库设计
### 3.1 用户表
### 3.2 [其他表]

## 四、API 接口设计
### 4.1 用户模块
### 4.2 [其他模块]

## 五、积分与等级系统 (如适用)

## 六、界面与功能设计
### 6.1 主界面布局
### 6.2 [功能模块]

## 七、项目目录结构

## 八、开发阶段规划

## 九、部署方案

## 十、风险与应对

---

**文档版本**：v1.0
**创建时间**：YYYY-MM-DD
**最后更新**：YYYY-MM-DD

## 更新日志
### v1.0 (YYYY-MM-DD)
- Initial version
```

## ASCII Wireframe Examples

### Main Layout
```
┌────────────────────────────────────────┐
│              Header                     │
├──────────┬─────────────────────────────┤
│          │                             │
│  Sidebar │       Content Area          │
│          │                             │
│  · Nav1  │  ┌─────────────────────┐    │
│  · Nav2  │  │                     │    │
│  · Nav3  │  │                     │    │
│          │  └─────────────────────┘    │
│          │                             │
└──────────┴─────────────────────────────┘
```

### Data Model
```typescript
interface Entity {
  _id: ObjectId;
  field1: string;
  field2: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### API Table
| Method | Path | Description | Request | Response |
|--------|------|-------------|---------|----------|
| GET | /api/items | List items | - | {items[]} |
| POST | /api/items | Create item | {data} | {item} |

## Validation Checklist

Before finalizing, verify:
- [ ] All user requirements addressed
- [ ] Data models complete and consistent
- [ ] API endpoints cover all operations
- [ ] UI designs show all key screens
- [ ] No contradictions between sections
- [ ] Version and changelog updated
- [ ] Document is well-formatted

## Common Update Scenarios

### Adding New Feature
1. Update data models if needed
2. Add API endpoints
3. Add UI design
4. Update development phases
5. Increment version

### Refining Existing Feature
1. Update specific section
2. Check related sections for consistency
3. Update changelog

### Architecture Change
1. Update architecture diagram
2. Update technology stack
3. Review all affected sections
4. Major version increment
