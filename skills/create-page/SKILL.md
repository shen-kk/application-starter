---
name: create-page
description: 在 Kivo 中新增或调整后台列表时使用。
---

# 后台列表

先读 AGENTS.md 与 project.config.json，确认目标端已启用。

运行 pnpm generate:page products 商品，按需求替换英文 key 和实体名。编辑 apps/admin/src/views 里的字段、状态和数据源。检查 /products 的搜索、无结果、分页、编辑校验和只读角色。不要手写菜单或页面模板。

执行 pnpm check 和 pnpm build，运行当前工程已有的测试。交付时说明修改、验证及未测试平台。
