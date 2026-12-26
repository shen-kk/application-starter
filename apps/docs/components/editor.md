# RichEditor 富文本

支持标题、粗体、斜体、删除线、引用、列表、清除格式、撤销和重做。通过工具栏、粘贴或拖放插入图片和视频。编辑器按需加载，普通列表无需下载编辑器代码。

<Demo name="editor" :height="570" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/editor.demo.vue
<<< @/../../packages/pro/examples/useDemoUpload.ts
:::

## 接入

绑定 `v-model` 读写 HTML，传入 [上传函数](./upload)。支持 JPEG、PNG、GIF、WebP、MP4 和 WebM。上传成功后在当前光标处插入，视频使用浏览器原生控件，能否播放取决于编码支持。选中媒体后按退格键删除。删除正文内容不会删除服务器上的原文件。

|参数|说明|
|---|---|
|upload|必传，接收文件及进度、取消信号，返回地址|
|maxSize|单个文件的字节上限，默认 20 MiB|
|disabled、placeholder|只读状态与空白提示|
|@busy|上传期间为 true，适合禁用提交按钮|
|@uploaded、@error|上传成功的文件对象或失败消息|

示例默认仅在当前标签页预览。勾选上传后只对新文件生效。保存前检查是否仍含临时 blob 地址。服务端应校验媒体来源，按允许的标签与属性清理 HTML，避免直接渲染未经处理的内容。
