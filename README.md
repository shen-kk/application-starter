# Kivo · 多端应用模板
[官网](https://shen-kk.github.io/Kivo/) · [在线体验](https://shen-kk.github.io/Kivo/admin/overview/?preview=1) · [创建项目](https://shen-kk.github.io/Kivo/create/) · [在线文档](https://shen-kk.github.io/Kivo/docs/) · [AI 开发与升级](apps/docs/toolkit.md)

```sh
npm exec --yes --package=https://shen-kk.github.io/Kivo/create/create-kivo-0.1.0.tgz -- create-kivo
```


小象助手名为 Kiki，可通过 `mascotName` 修改。默认名称为 `Kivo`，可在 `project.config.json` 中修改，随后执行 `pnpm brand:sync`。桌面端使用[可折叠侧栏](docs/screenshots/desktop.png)。桌面和手机 App 保留[本地微应用](apps/docs/platforms.md#本地微应用)接入能力，默认清单为空。修改 micro-apps 清单和页面后运行 `pnpm micro:sync`。仓库使用 pnpm Workspace 管理各端及共享源码，Turborepo 负责构建缓存。

![通用工作台](docs/screenshots/overview.png)

[组件使用说明](#公共组件) · [后台权限](apps/docs/admin.md) · [数据表格](docs/screenshots/table.png) · [菜单与权限](docs/screenshots/access.png) · [偏好设置](docs/screenshots/settings.png) · [富文本截图](docs/screenshots/editor.png) · [生成新项目](apps/docs/lists.md)

## 启动

推荐使用 Node.js 24.14+ 和 pnpm 11.25。Intel Mac 上若原生 pnpm 无法切换到指定版本，工作区会沿用已安装的 pnpm。以下命令从仓库根目录运行。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

使用本地开发账号 `admin` 和密码 `123456` 登录[工作台](http://localhost:5173/overview)。左侧「组件演示」提供 15 个可操作示例。其他角色与上线要求见[管理后台](apps/docs/admin.md)。

| 应用 | 启动命令 | 本地入口 |
| --- | --- | --- |
| Vue 3 管理后台 | pnpm dev:admin | [5173](http://localhost:5173) |
| Astro 官网 | pnpm dev:website | [4321](http://localhost:4321) |
| Tauri 桌面前端 | pnpm dev:desktop-web | [1420](http://localhost:1420) |
| Nitro Mock | pnpm dev:mock | [OpenAPI](http://localhost:3001/openapi.json) |
| VitePress 手册 | pnpm dev:docs | [5174](http://localhost:5174) |
| uni-app x | 用 HBuilderX 打开 apps/mobile | [设备运行说明](apps/mobile/README.md) |

也可直接使用 `pnpm dev:all` 一次启动所选的 Web 开发服务、桌面前端和 Mock。启动桌面原生开发前先退出该命令以释放 1420 端口。各服务可以在不同终端独立运行。官网跳转到后台和文档时需要启动对应服务。正式部署请设置 PUBLIC_ADMIN_URL、PUBLIC_DOCS_URL 和 VITE_DOCS_URL。

## 生成自己的项目

```sh
pnpm create:project ../my-store 云端商店 admin,website,docs
cd ../my-store
pnpm install
pnpm generate:page products 商品
pnpm dev:admin
```

访问 [商品管理](http://localhost:5173/products)。目标目录须为新目录，使用其他项目时先停止已占用的 5173 服务。应用参数可从 admin、website、desktop、mobile、mock、docs 中选择，省略时选择全部。生成器复制所选应用及依赖的公共源码，跳过构建产物、node_modules 和本地环境文件。生成后请保留新项目自己的 pnpm-lock.yaml。

更换产品名和主色请编辑 [project.config.json](project.config.json)，执行 `pnpm brand:sync` 并重启服务。应用标识与品牌名独立，发布前请替换 com.shenkk.kivo 和各平台 AppID。图标源文件见 apps/desktop/logo.svg 和 packages/design/src/index.ts。

## 组件与交互

运行 `pnpm dev:docs` 后打开 [组件总览](http://localhost:5174/components/)。文档自带 15 个交互示例和完整源码，可独立运行。搜索面板与表格分离，设置字段 `searchable: true` 即可加入展开区。表头和分页固定，数据行在剩余区域滚动。

- 列表配置放在 [views](apps/admin/src/views)，不写模板或 CSS。路由和菜单自动注册。`pnpm check` 会拒绝标准列表引入第三方 UI、加载样式及执行渲染代码。状态页签、筛选和编辑表单共用一个状态字典。默认首页为通用工作台。新页面会自动注册到应用页面分组。
- [ListPage](packages/pro/src/ListPage.vue) 集中管理状态页签、搜索、列、分页、导出和空状态。[useList](packages/pro/src/useList.ts) 处理请求取消、分页、筛选与删除回退。[SchemaForm](packages/pro/src/SchemaForm.vue) 按字段生成表单。
- 修改 [主题变量](packages/design/src/theme.css) 与 [主题适配](packages/ui/src/AppProvider.vue) 控制 Web 的公共外观。设置面板支持导入导出 JSON、布局、明暗模式、主题色、圆角、字号、阴影、水印、动效和视觉辅助。
- 在 [插件入口](apps/admin/src/plugins/index.ts) 注册表格操作。项目配置里的 plugins.exportCsv 控制当前页导出。按钮权限只用于前端演示。
- 可在 apps/admin/.env.local 写入 `VITE_API_BASE=http://localhost:3001/api`，重启后台后接入 Mock。服务提供用户、订单和临时附件示例，进程重启后记录重置、附件清空。新增资源请实现对应接口或传入自己的 Source。正式环境需配置身份认证及后端授权。

## 构建与验证

```sh
pnpm check
pnpm exec playwright install chromium --only-shell
pnpm test
pnpm test:production
```

`pnpm build` 构建后台、官网、桌面 Web 资源、Mock 和手册。`pnpm test:production` 先执行该构建，再从产物目录启动短期测试服务，检查表格渲染、路由按需加载、静态官网、桌面前端和 Mock。测试使用模拟数据，本地开发时请勿接入真实服务。

桌面原生应用需先安装 [Tauri 平台依赖](https://v2.tauri.app/start/prerequisites/)。停止占用 1420 的预览后运行 `pnpm dev:desktop`。macOS 和 Windows 分别执行 `pnpm build:desktop`，产物在 apps/desktop/src-tauri/target/release/bundle。macOS 仅构建 .app 可以执行 `pnpm --filter @kit/desktop tauri build --bundles app`。

移动端不参与上述 Web 构建。静态检查只验证项目入口、组件引用及 SFC 语法，原生运行、小程序、第三方插件和性能仍需真机验收。[架构记录](docs/architecture-decisions.md) 区分当前代码与后续计划。[AI 开发约定](AGENTS.md) 说明可修改边界。

## 发布边界

仓库尚未指定开源许可证。公共包采用 workspace 本地引用，未发布到 npm。生产环境的服务端认证、文件存储、支付、同步和推送需自行接入。


## 公共组件

运行 `pnpm dev:docs` 后在[组件中心](http://localhost:5174/components/)查看可运行示例。业务页面只引用共享包，避免重复实现。

|使用场景|文档与示例|
|---|---|
|内容与附件|[富文本](apps/docs/components/editor.md)、[文件上传和预览](apps/docs/components/upload.md)、[图片裁剪](apps/docs/components/crop.md)|
|表单与选择|[动态表单](apps/docs/components/conditional.md)、[树形和区域选择](apps/docs/components/selection.md)|
|批量编辑|[穿梭框与排序](apps/docs/components/organize.md)、[Excel 导入导出](apps/docs/components/excel.md)|
|列表操作|[表格](apps/docs/components/table.md)、[异步确认和复制](apps/docs/components/utility.md)|

演示身份、浏览器存储与内存文件接口仅供本地开发。上线前应接入服务端鉴权、文件内容校验和持久存储。
