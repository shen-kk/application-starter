# Modal 模态框

点击编辑，修改后取消，再次打开可看到上一次保存的名称。编辑草稿和已保存数据各自独立。

<Demo name="modal" :height="320" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/modal.demo.vue
:::

## 常用参数

|属性|默认值|行为|
|---|---|---|
|v-model:open|由调用方提供|双向控制显示|
|title|无|使用动作和对象说明任务|
|width|500|最大宽度会为窄屏保留边距|
|centered|true|水平居中，向上偏移视口高度的 6%，最多 56px|
|draggable|true|拖动标题栏移动，重开恢复默认位置，四周保留至少 12px|
|mask-closable|false|点击遮罩时保留草稿|
|confirm-loading|false|确认按钮显示等待状态|
|ok-text、cancel-text|中文语言包|覆盖按钮文字|
|footer|默认按钮组|传入 null 隐藏底栏|

## 事件和插槽

`@ok` 执行保存，成功后把 open 设为 false。`@cancel` 用于取消、关闭按钮和 Escape。默认插槽放正文，`#title`、`#footer` 可替换标题和底栏。长内容只滚动正文。

异步任务期间同时设置 `:keyboard="!busy"`、`:closable="!busy"` 和 `:cancel-button-props="{ disabled: busy }"`，再在提交函数入口拦截重复点击。危险操作请使用[删除确认](./delete)。
