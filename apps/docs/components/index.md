# 组件总览

标准列表只写字段和数据源。下面的交互示例使用模板中的同一份组件源码，刷新后重置演示数据。点开“查看完整示例源码”可以直接复制运行代码。

<div class="component-catalog">
<a href="./editor.html"><b>RichEditor · 富文本</b><span>图文编辑、视频、拖放与粘贴上传。</span></a>
<a href="./upload.html"><b>文件上传与预览</b><span>批量上传、进度、取消和失败重试。</span></a>
<a href="./utility.html"><b>复制与异步确认</b><span>剪贴板、提交等待、错误与重试。</span></a>
<a href="./table.html"><b>ListPage · 标准表格</b><span>固定表头与分页，切换密度、配置列、增删改。</span></a>
<a href="./search.html"><b>ListSearch · 搜索区</b><span>关键词、状态、展开条件和请求参数。</span></a>
<a href="./form.html"><b>SchemaForm · 字段表单</b><span>必填、邮箱和金额校验，定位第一个错误。</span></a>
<a href="./modal.html"><b>Modal · 编辑弹窗</b><span>受控开关、取消还原、确认和异步提交。</span></a>
<a href="./delete.html"><b>DeleteDialog · 删除确认</b><span>明确删除对象，处理等待和失败重试。</span></a>
<a href="./controls.html"><b>基础控件</b><span>按钮、输入框、选择器、抽屉、开关和消息。</span></a>
<a href="./actions.html"><b>表格操作与权限</b><span>注册工具栏操作，控制可见性与导出范围。</span></a>
<a href="./theme.html"><b>AppProvider · 主题</b><span>切换明暗、字号、圆角与品牌色。</span></a>
<a href="./mobile.html"><b>MobileSettings · 系统设置</b><span>uni-app x 外观、存储和恢复默认。</span></a>
<a href="./crop.html"><b>ImageCrop 图片裁剪</b><span>缩放、调整位置、生成方形 PNG。</span></a>
<a href="./excel.html"><b>Excel 导入与导出</b><span>下载模板、表头映射、必填校验。</span></a>
<a href="./selection.html"><b>树形选择与地区级联</b><span>搜索团队树，选择省、市、区。</span></a>
<a href="./organize.html"><b>穿梭框与拖拽排序</b><span>批量选列，拖拽或键盘调整顺序。</span></a>
<a href="./conditional.html"><b>动态表单</b><span>字段联动、条件校验与提交过滤。</span></a>
</div>

## 修改位置

|需要修改|入口|影响|
|---|---|---|
|商品有哪些列|`apps/admin/src/views/products.ts`（生成后）|仅商品|
|全部列表的查询与翻页|`packages/pro/src/useList.ts`|所有标准列表|
|输入校验、错误提示|`packages/pro/src/SchemaForm.vue`|列表编辑器及直接调用的表单|
|弹窗底栏和通用控件|`packages/ui/src`|Admin 与桌面应用|
|应用主色和产品名|`project.config.json`|同步品牌后由所选应用读取|

组件页中的 Vue 代码用于理解封装或开发新组件。标准业务页面请使用[生成器](../lists)，不要将完整组件复制进 `views`。
