# Kivo 设计资源

将 logo.svg 拖进 Figma，使用兼容 Tokens Studio 的导入器加载 tokens.json。颜色与间距来自 packages/design/src/theme.css 的浅色根变量。修改源变量后运行 pnpm site 更新导出。此包是设计素材，不含原生 .fig 文件。

使用 4px 基础间距，表格保持固定表头和分页。画板建议覆盖 1440、1024 和 390px。交互组件需提供默认、悬停、按下、禁用、加载、空数据与错误效果。焦点不能只靠颜色表达。表单校验错误应展示在字段附近。
将 components.svg 拖入设计稿可编辑按钮、搜索栏和表格的参考图层。
