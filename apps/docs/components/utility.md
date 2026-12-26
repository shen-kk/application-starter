# CopyButton 复制和 AsyncConfirm 异步确认

可编辑内容后复制或发布。勾选模拟失败后，首次发布会保留弹窗，点击重试即可完成。

<Demo name="utility" :height="330" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/utility.demo.vue
:::

## 组件参数

- CopyButton 接收 text、disabled。空文本禁止复制，成功后短暂提示。浏览器要求安全上下文和剪贴板权限。
- AsyncConfirm 接收 title、label、action、disabled 和 danger。默认插槽说明影响范围。action 返回 Promise，等待时禁止重复提交和关闭，成功后触发 success，失败保留弹窗供重试。
