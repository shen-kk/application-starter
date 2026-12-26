# 穿梭框与拖拽排序

批量选列，拖拽或键盘调整顺序。

<Demo name="organize" :height="590" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/organize.demo.vue
:::

## 使用说明

Transfer 用 data-source 接收 key、title 记录，通过 v-model:target-keys 同步已选键。示例将已选项映射到 SortableList，排序后同步回穿梭框。

SortableList 通过 v-model 接收带唯一字符串 id 和 label 的数组，生成新数组回传。桌面可拖动，触屏与键盘可用上移、下移按钮。disabled 禁止调整顺序。
