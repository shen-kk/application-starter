---
name: create-component
description: 在 Kivo 中新增或调整公共组件时使用。
---

# 公共组件

先读 AGENTS.md 与 project.config.json，确认目标端已启用。

检查 packages/ui/src/index.ts 是否已有等价组件。优先扩展公共组件并导出类型，颜色来自 packages/design。验证键盘焦点、禁用、加载、空状态、错误、暗色及窄屏。选了 docs 时同步组件示例。

执行 pnpm check 和 pnpm build，运行当前工程已有的测试。交付时说明修改、验证及未测试平台。
