# 表格操作与权限

后台通过 Vue 的 provide 向列表注入 `tablePolicy`。演示角色与菜单授权见[管理后台](../admin)。公共表格调用 `allowed(resource, action)` 决定哪些操作可见。缺少提供器时默认只读。

## 添加插件

在 `apps/admin/src/plugins/index.ts` 注册插件。下面的示例把当前页复制为 JSON，使用已有导出权限。浏览器需要允许剪贴板写入。

```ts
import { Copy } from '@lucide/vue'

plugins.push({
  id: 'copy-page',
  label: '复制当前页',
  icon: Copy,
  permission: 'export',
  async run({ items }) {
    await navigator.clipboard.writeText(JSON.stringify(items))
  },
})
```

## 接口与权限

`ToolbarPlugin.run` 接收 `schema`、`items`、从 1 开始的 `page`、按当前顺序排列的 `columns` 和布尔值 `selected`。插件声明 `selectionLabel` 后，勾选时显示该名称，items 只包含选中的记录。未声明时仍处理整页。无数据、正在加载或请求失败时禁用操作。执行期间禁止重复触发。运行失败会显示消息。

|权限|示例|
|---|---|
|create|新增按钮|
|edit|行编辑|
|delete|行删除与确认弹窗|
|export|当前页或选中记录的 CSV、复制插件|

现有 CSV 导出由 `project.config.json` 的 `plugins.exportCsv` 控制，按当前列顺序导出可见字段，主列下方的邮箱单独导出。列隐藏不等于数据授权。正式接口必须在服务端检查资源、操作权限和可用字段。
