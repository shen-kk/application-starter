# FileUpload 上传和 FilePreview 预览

选择或拖放多个文件。点击已上传的文件名预览图片、视频或音频，其他格式提供下载。可取消进行中的请求，失败后重试或移除。

<Demo name="upload" :height="490" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/upload.demo.vue
<<< @/../../packages/pro/examples/useDemoUpload.ts
:::

## 上传接口

先运行 `pnpm dev:mock`，勾选示例中的上传选项，再选择非敏感测试文件。默认未勾选时只生成页面内临时地址，不发送请求。项目中直接传入以下函数即可使用 HTTP 上传。

```ts
import { httpUpload } from '@kit/ui'
const upload = httpUpload('http://localhost:3001/api/files', {field:'file',timeout:120000})
```

适配器用 multipart/form-data 提交单个文件，返回 JSON 形如 `{"url":"/api/files/文件ID"}`。可传 headers，或自己实现 `UploadHandler(file, { signal, progress })`，调用 progress 报告 0 至 100 的进度，返回可访问地址的 Promise。需响应取消信号。

|参数|说明|
|---|---|
|v-model|UploadedFile 数组，每项含 name、url、type、size，仅包含成功项|
|upload|必传，富文本和附件共用|
|accept|英文逗号分隔的 MIME、通配符或扩展名，默认不限|
|maxCount、maxSize|默认 5 个，每个 20 MiB，以字节设置|
|disabled|禁止选择和移除，允许查看|
|@busy、@error|是否有待完成上传、失败消息|
|@remove、@success|移除或成功的文件对象，移除不发远端删除请求|

独立预览用 `<FilePreview v-model:open="open" :file="file" />`，关闭时卸载播放器。

Mock 只接受 JPEG、PNG、GIF、WebP、MP4、WebM、PDF、纯文本。最多暂存 100 个文件、合计 60 MiB，先淘汰最早上传的文件，重启后丢失。仅限本机开发，正式服务需要身份授权、文件内容校验、持久存储和清理机制。
