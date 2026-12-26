# ListSearch 搜索区

点击展开，选择商品分类并查询。收起后，展开按钮会显示已填写的扩展条件数量。隐藏搜索区不会清空条件。

<Demo name="search" :height="340" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/search.demo.vue
:::

## 参数和事件

|名称|类型|说明|
|---|---|---|
|schema|ListSchema|读取业务名称、状态和可搜索字段|
|filters.q|string|不区分大小写的全字段关键词|
|filters.status|string|按状态精确匹配，空字符串表示全部|
|filters.criteria|字符串键值对象|额外条件，字段之间同时满足|
|v-model:expanded|boolean|可选。由父级记住展开状态，默认收起|
|@search|事件|点击查询或按 Enter 后提交|
|@reset|事件|父组件清空三类条件并重新查询|

## 添加搜索项

将字段加入页面的 `fields`。有 `options` 时自动渲染下拉框，其他字段使用输入框。状态字段自动生成，无需重复声明。

```ts
{ key: 'customer', label: '客户', searchable: true }
```

`useList` 在查询时复制条件，之后编辑输入框不影响已提交的分页请求。状态页签也会提交当前条件。远程请求映射为 `filter[customer]`，查看[完整接口](../source)。
