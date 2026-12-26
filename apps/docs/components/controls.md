# 基础控件

通用交互通过 `@kit/ui` 引入，应用入口使用 [AppProvider](./theme) 统一语言与外观。下例可操作开关、预览抽屉和保存消息。

<Demo name="controls" :height="285" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/controls.demo.vue
:::

## 常用绑定

|组件|属性或事件|用途|
|---|---|---|
|Button|type、danger、loading、disabled、@click|主操作、危险操作、请求等待|
|Input|v-model:value、allow-clear、@pressEnter|文本和清空|
|Select|v-model:value、options|选项使用 label 和 value|
|Switch、Checkbox|v-model:checked|布尔开关和复选|
|Drawer|v-model:open、title、width|承载偏好设置等辅助面板|
|Popover|trigger、placement、#content|列设置和角色菜单|
|Spin|spinning|请求中的局部加载|
|Pagination|current、page-size、total、@change|由 useList 维护分页状态|
|Toast|success、error|操作反馈，字段校验使用行内信息|
|Logo|无|使用公共品牌图形|

这些基础控件保留 Ant Design Vue 的绑定方式。列表业务页仅填写配置。通用弹窗已单独封装，参见 [Modal](./modal)。
