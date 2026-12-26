# 动态表单

字段联动、条件校验与提交过滤。

<Demo name="conditional" :height="330" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/conditional.demo.vue
:::

## 使用说明

在 SchemaForm 的字段上配置 visibleWhen，key 指定依赖字段，equals 指定精确匹配值。optional 允许留空，输入内容后仍会检查字段格式。

切换为邮件后必须填写有效邮箱。切回站内后保留草稿，隐藏字段不参与校验。提交时先调用 validate()，再用 values() 取得可见字段。不要直接提交完整草稿。
