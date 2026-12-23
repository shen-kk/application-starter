# 多端应用开发约定

- 从 project.config.json 和各应用 package.json 确认实际选用的端，禁止为未选用的平台添加运行时依赖。
- 标准后台列表以 apps/admin/src/views 下的页面为例。运行 `pnpm generate:page products 商品` 生成定义。页面只声明字段、状态、数据源和业务配置。不要复制页面模板、写样式、直接引入 UI 库或在业务配置中拼装视图。
- 表头、操作、分页和状态展示统一修改 packages/pro。交互逻辑改 useList，字段编辑与校验改 ListEditor。更改后同时验证用户和订单两页。字段扩展须同步更新类型、实现与示例。
- 第三方 UI 通过 packages/ui、packages/pro 的表格适配器或移动端 components 接入。主题从 packages/design 和项目配置读取。修改品牌后执行 `pnpm brand:sync`，保留已发布的应用标识。
- 移动端固定为 uni-app x Vapor 和 Wot UI X。检查目标平台支持，避免直接依赖浏览器 DOM。移动端页面使用已有公共组件。
- 持久化样例和 Mock 仅供开发。权限与身份验证需在真实服务端执行。不要提交本地凭据、签名文件或构建目录。
- 交付前运行 `pnpm check` 和 `pnpm build`。若存在测试命令，运行 `pnpm test` 与 `pnpm test:production`。接口变更同步 OpenAPI。列明未经真机验证的平台。
