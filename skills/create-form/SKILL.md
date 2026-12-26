---
name: create-form
description: 在 Kivo 中新增或调整表单时使用。
---

# 表单

先读 AGENTS.md 与 project.config.json，确认目标端已启用。

读取 packages/pro/src/SchemaForm.vue 和 ListEditor。字段使用公共类型和状态字典，给必填、格式、长度及条件显示定义验证。验证错误时聚焦首错，取消后重新打开检查状态复位。

执行 pnpm check 和 pnpm build，运行当前工程已有的测试。交付时说明修改、验证及未测试平台。
