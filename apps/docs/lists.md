# 标准列表开发

在仓库根目录运行命令生成一个新页面。若文件已存在，生成器会退出，保留原文件。

```sh
pnpm generate:page products 商品
```

后台自动发现 `apps/admin/src/views/products.ts` 并生成菜单与路由。刷新后打开 `/#/products`。默认使用本机空数据集，点击新增商品即可开始。远程模式需要另行增加对应接口或指定自定义数据源。

## 字段约定

- `key` 对应唯一的路由和数据集，必须和文件名相同。每条记录需要字符串 id、name 和 status。
- `statuses` 至少包含一种非空且唯一的状态。状态页签、筛选和编辑表单共用这份配置，新增时默认选中第一项。前三项依次使用成功、提醒和中性色，之后的状态使用中性色。
- `fields` 同时驱动表格和编辑表单。name 是主列，email 放在名称下方，money 校验两位小数并以人民币展示，date 是只读时间，options 为下拉选项。
- 给字段添加 `min` 可指定最小列宽。表头、行高、密度、工具按钮和分页由公共组件控制。
- 复杂接口可实现 `packages/data` 下的 Source，提供 list、save、remove。将实现传入页面的 source，避免在配置内请求接口。

例如商品只有两种状态时，在生成的商品配置中设置 `const statuses = ['在售', '下架']`。状态页签会显示商品总数、在售和下架。远程数据源的 `counts` 第一项为总数，后续各项与状态顺序一致。

页面仅放静态配置和具名常量。可从 `@kit/data` 引用字典，或从 `../api/products` 引用已实现的 `Source` 实例。直接引入 UI 和样式、动态加载模块或内联渲染函数都会被 `pnpm check` 拦截。删除演示列表后，默认路由会自动转到第一张可用的列表。没有列表时显示工作台。

## 应该在哪里改

| 需求 | 文件 |
| --- | --- |
| 新增业务字段 | apps/admin/src/views 下的页面定义 |
| 改变所有表格的交互 | packages/pro/src/useList.ts |
| 修改编辑流程和字段校验 | packages/pro/src/ListEditor.vue 和 SchemaForm.vue |
| 增加筛选条件 | 给字段设置 searchable，详见 [搜索区](./components/search) |
| 调整表格列、工具栏与单元格 | packages/pro/src/ListPage.vue |
| 调整所有列表样式 | packages/pro/src/list.css |
| 调整 Web 主题 | packages/design/src/theme.css 和 packages/ui/src/AppProvider.vue |

## 回归检查

运行 `pnpm check` 检查列表定义。在模板仓库运行 `pnpm test`。手动确认两个示例页的字段独立、密度同步，暗色模式下表头、悬停行和弹窗均清晰可读。按下 Enter 搜索会回第一页，刷新保留页码。

## 操作权限与导出

左下角头像可切换管理员、普通成员和只读访客。普通成员可以新增、编辑、导出订单，无法删除订单或更改用户。刷新后保留身份。管理员可通过[菜单与权限](./admin)调整授权。这是 UI 演示。接入真实服务时必须在服务端校验权限。

应用入口将权限函数与工具栏插件注入公共列表。插件通过 `ToolbarPlugin` 声明操作名、权限、图标和执行函数。示例见 `apps/admin/src/plugins/index.ts` 和 `csv.ts`。在 `project.config.json` 中设置 `plugins.exportCsv` 为 false 即可关闭所有列表页的导出入口。

## 按模块创建项目

在模板仓库中执行以下命令。生成器只接受新目录，默认选择全部应用。最后一个参数可用逗号分隔 admin、website、desktop、mobile、mock 和 docs。

```sh
pnpm create:project ../my-store 云端商店 admin,website,docs
cd ../my-store
pnpm install
pnpm generate:page products 商品
pnpm dev:admin
```

生成器只带入所选应用和相关公共包，生成后的项目维护自己的依赖锁文件。升级公共包的发布和迁移流程仍需单独配置。
