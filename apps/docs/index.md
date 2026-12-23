# 快速开始

[组件总览](./components/) · [富文本](./components/editor) · [文件上传](./components/upload) · [表格示例](./components/table) · [表单校验](./components/form) · [搜索条件](./components/search) · [删除确认](./components/delete)

手册自带可操作的组件示例。点开示例下方的源码即可查看完整实现。使用顶部搜索，或按 ⌘ K / Ctrl K 查找配置。

## 启动项目

使用 Node 24.14+ 与 pnpm 11，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev:admin
```

如需同时预览官网、后台、桌面前端、文档和 Mock，可以用 `pnpm dev:all` 启动所选服务。

打开 [管理后台](http://localhost:5173)，选择[演示身份](./admin)并登录。用户和订单示例默认停用。管理员可在「菜单与权限」中启用，两页共享同一个列表组件。点击状态页签可按状态筛选，在工具栏可以导出当前页或选中记录、刷新、切换密度、调整列顺序及显隐。演示数据默认存储在当前浏览器中。请勿录入真实客户数据。

## 自定义名称和主色

修改根目录的 `project.config.json`，执行 `pnpm brand:sync`，重启开发服务。主色采用六位十六进制格式。保留桌面 identifier 和小程序 appid，发布新应用前需要单独配置它们。旧站点已经保存的主题色可在偏好设置中恢复默认。

## 开发入口

| 应用 | 命令 | 本地地址 |
| --- | --- | --- |
| 后台 | pnpm dev:admin | [5173](http://localhost:5173) |
| 官网 | pnpm dev:website | [4321](http://localhost:4321) |
| 桌面前端 | pnpm dev:desktop-web | [1420](http://localhost:1420) |
| Nitro 示例 | pnpm dev:mock | [OpenAPI](http://localhost:3001/openapi.json) |
| 开发手册 | pnpm dev:docs | [5174](http://localhost:5174) |

[创建标准列表页](./lists) · [接入桌面和移动端](./platforms)
