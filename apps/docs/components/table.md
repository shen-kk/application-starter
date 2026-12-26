# ListPage 标准表格

下面是完整的内存商品表。切换状态、编辑商品、隐藏列或删除最后一页的数据，无需启动后台或 Mock。可单独打开示例查看宽屏布局。

<Demo name="table" :height="670" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/table.demo.vue
:::

## 业务配置

`defineListPage` 接受以下参数。路由和菜单从 `views/*.ts` 自动注册。

|参数|类型|约定|
|---|---|---|
|key|string|与文件名一致，保留 overview、access、login|
|title、entity|string|页面标题和单条业务对象名称|
|statuses|string[]|非空、不重复，用于状态筛选和表单选项|
|fields|[Field](./form) 数组|必须包括 name 和 status，id 留作行标识|
|source|[Source](../source)|省略时根据 VITE_API_BASE 选择本地或 HTTP|

## 图文组合列

在页面定义中加入以下配置，`product` 必须是 fields 中的普通文本字段。表格将产品名称、缩略图和编号合并到第一列，点击整组信息打开详情。表单、搜索和导出仍使用独立字段。未配置图片或加载失败时显示默认图标。

```ts
record: {
  titleKey: 'product',
  label: '商品信息',
  thumbnails: { '团队版年付': '/plans/team.svg' },
}
```

## 组件接口

`@kit/pro/ListPage` 接收 `schema` 和布尔值 `compact`。点击密度按钮触发 `density`，外层更新偏好，所有页面随之切换。紧凑行高 48px，默认 54px。表格按 `schema.key` 保存列顺序和显隐。切换不同 schema 时要用不同的 Vue key。

## 高度与行为

- 表格所在父级必须有确定高度，并使用纵向 flex 布局。中间容器设置 `min-height: 0`。
- 表头和分页固定在表格区域上下边缘。只有表体滚动。空表、少量数据和加载失败时保留分页位置。
- [搜索](./search)从第一页开始。刷新保留当前页，删除末页最后一条后自动回退。切换查询时旧请求被取消。
- 名称和邮箱合并显示，金额以人民币展示。窄屏操作列收进菜单，其他列横向滚动。
- 默认不开放写操作。使用 [tablePolicy](./actions) 注入权限和插件。

## 记录详情与选中操作

点击主列可打开详情抽屉。上一条和下一条在当前页内切换，编辑入口由权限控制。主列固定显示，其他列可用列设置中的箭头移动，也可恢复默认顺序。

有选中操作的插件会启用复选列。勾选行或全选本页后，导出按钮改为导出选中。翻页、重新查询后选择会清空。页签保留规则见[管理后台](../admin)。

## 调整公共行为

|行为|维护文件|
|---|---|
|详情抽屉|`packages/pro/src/RecordDetails.vue`|
|列顺序和显隐|`packages/pro/src/useColumns.ts`|
|控件与列|`packages/pro/src/ListPage.vue`|
|固定布局和行样式|`packages/pro/src/list.css`|
|分页、查询、请求取消|`packages/pro/src/useList.ts`|
|VXE 组件和语言|`packages/pro/src/grid.ts`|
