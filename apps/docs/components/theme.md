# AppProvider 主题

在应用根部提供语言与主题。此示例在独立预览区域中切换明暗和圆角，不会更改手册主题。

<Demo name="theme" :height="205" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/theme.demo.vue
:::

## 参数

|属性|默认值|效果|
|---|---|---|
|dark|false|切换组件算法与根元素的 data-mode|
|primary|项目主色|映射到主按钮、选中和焦点状态|
|radius|12|设置公共容器圆角，基础控件按比例缩放|
|font-size|14|设置页面和组件字号|

## 主题层次

`project.config.json` 定义品牌，修改后运行 `pnpm brand:sync`。`packages/design/src/theme.css` 定义背景、边线、文本和状态色。`packages/ui/src/AppProvider.vue` 负责将参数传给控件。后台用户偏好优先于项目默认值，测试新主色前可在设置面板恢复默认。

应用根节点只挂载一次。预览多个主题时使用独立文档，因为提供器会同步根节点变量。
