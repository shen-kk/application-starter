# Excel 导入与导出

下载模板、表头映射、必填校验。

<Demo name="excel" :height="455" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/excel.demo.vue
:::

## 使用说明

从 @kit/ui 导入 importXlsx 和 exportXlsx。列定义 SheetColumn 提供 key、label 和可选的 required。导出按列顺序写入文本，编号前导零会保留。传入空数组可下载只有表头的模板。

importXlsx(file, columns, limit) 默认只读取第一张表，限制 5 MB、100 列、5000 行。按表头名称匹配，忽略空行及多余列，拒绝重复表头、缺失列和映射字段中的公式。返回字符串记录数组，提交前还应按业务规则校验。仅对已知来源的小文件使用浏览器解析，大文件和不可信文件应在服务端隔离处理。
