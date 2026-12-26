---
name: create-module
description: 在 Kivo 中新增或调整功能模块时使用。
---

# 功能模块

先读 AGENTS.md 与 project.config.json，确认目标端已启用。

先列出资源、角色和操作矩阵。依次使用 create-api、create-page 和 create-form 指引。桌面和移动本地模块按 micro-apps/manifest.json 配置后运行 pnpm micro:sync。验证未授权角色和重新进入状态。

执行 pnpm check 和 pnpm build，运行当前工程已有的测试。交付时说明修改、验证及未测试平台。
