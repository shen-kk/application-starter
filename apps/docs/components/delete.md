# DeleteDialog 删除确认

用户和订单共用同一套删除确认框。请把具体对象名称传进去，让使用者在确认前看清会删除什么。

<Demo name="delete" :height="300" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/delete.demo.vue
:::

## 接口

|名称|类型|说明|
|---|---|---|
|v-model:open|boolean|控制打开和取消|
|title|string|动作名称，如删除订单|
|name|string|当前对象名称，长内容会换行|
|busy|boolean|等待时锁定按钮、关闭和 Escape|
|error|string|删除失败时显示的错误信息|
|@confirm|事件|调用实际删除逻辑，成功后再关闭|

## 回归要求

确认按钮保持危险色。取消在左、确认在右且同一行。取消操作须保留原记录。不要在应用的样式表中给所有 `.ant-btn` 设置块级显示。公共按钮和底栏样式由 `packages/ui/src/controls.css` 管理。
