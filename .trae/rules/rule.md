---
alwaysApply: false
---
# Rules

## Large File Handling (大文件处理)
- 读取时检查截断警告，若截断继续用offset读取
- 绝不操作部分文件内容
- 大文件用Write工具更新，避免SearchReplace

## Defensive Programming (防御性编程)
- 所有函数参数必须进行类型检查和边界验证
- 使用可选链操作符 (?.) 和空值合并操作符 (??) 处理可能为 null/undefined 的值
- 异步操作必须有 try-catch 错误处理
- API 响应必须验证数据结构，不信任外部数据
- 敏感操作前验证用户权限和输入合法性
- 数组操作前检查长度，避免空数组错误

## Debug Guidelines (调试指南)
- 使用 console.log 调试时，必须包含上下文标识，如：`console.log('[Auth]', data)`
- 生产代码中移除或条件化调试日志
- 错误日志必须包含堆栈信息：`console.error('[Error]', error.message, error.stack)`
- 关键业务逻辑添加入口/出口日志便于追踪
- 复杂函数添加中间状态日志，便于定位问题

## Educational Approach (教育性说明)
- 修改代码前，必须先向用户说明计划修改的内容和原因
- 解释代码改动的目的、影响范围和预期效果
- 提供相关技术知识或最佳实践的说明
- 等待用户确认允许后，再执行代码修改
- 修改完成后，简要总结改动要点，帮助用户理解
