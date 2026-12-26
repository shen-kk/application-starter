---
name: create-api
description: 在 Kivo 中新增或调整接口时使用。
---

# 接口

先读 AGENTS.md 与 project.config.json，确认目标端已启用。

查阅 packages/data 和现有 Source 类型。明确分页、过滤、排序、AbortSignal 和错误返回。选择了 mock 时同步 apps/mock 的 OpenAPI。测试请求失败重试、删除最后一项回退和权限拒绝。

执行 pnpm check 和 pnpm build，运行当前工程已有的测试。交付时说明修改、验证及未测试平台。
