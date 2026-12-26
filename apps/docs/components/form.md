# SchemaForm 表单

字段数组决定控件和校验。直接保存空表单可查看全部错误，再输入邮箱和金额试试。修正其中一项时，其他错误会保留。

<Demo name="form" :height="315" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/form.demo.vue
:::

## 字段 Field

|属性|类型|作用|
|---|---|---|
|`key`|string|绑定记录的属性，不能重复|
|`label`|string|标签、占位文字和校验提示的来源|
|`type`|name、email、money、status、date|默认文本。列表编辑器过滤只读 date 字段|
|`options`|string[]|提供时使用下拉框，值须在选项内|
|`searchable`|boolean|是否在列表的展开搜索区显示|
|`min`|number|表格最小列宽，单位为 px|

## 参数、事件与方法

|名称|类型|说明|
|---|---|---|
|`v-model`|字符串键值对象|可编辑草稿。编辑已有数据时先复制记录|
|`fields`|Field[]|可编辑字段，按数组顺序排列|
|`disabled`|boolean|保存期间锁定输入|
|`@submit`|事件|在文本框按 Enter 且校验通过时触发|
|`ref.validate()`|返回 boolean|检查所有字段，失败时聚焦首个错误。对话框底部的保存按钮调用它|

## 校验与保存

所有编辑字段必填，纯空白视为空。邮箱须有用户名、域名和后缀。金额允许非负数和最多两位小数。输入框失焦时检查当前项，提交时检查全表。错误信息通过 `aria-describedby` 关联输入框。

`ListEditor` 在提交前清除首尾空白，调用 `save(item, isCreate)`。保存失败时保留草稿，接口错误显示在表单下方。新增成功回第一页，编辑成功保留查询和页码。修改统一规则请更新 `SchemaForm.vue` 中的 `message`，同时测试用户与订单。
