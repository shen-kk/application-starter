# 树形选择与地区级联

搜索团队树，选择省、市、区。

<Demo name="selection" :height="390" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/selection.demo.vue
:::

## 使用说明

TreeSelect 通过 tree-data 接收 title、value 和 children，v-model:value 保存节点值。设置 tree-node-filter-prop 为 title 按名称搜索，配置 multiple 可以多选。

RegionSelect 使用 options，节点包含 label、value 和 children，选中后返回完整的编码路径。示例只提供浙江省杭州市的两个区，正式项目按目标地区接入自己的区划字典。两个组件均支持 disabled、allow-clear 和 show-search。
