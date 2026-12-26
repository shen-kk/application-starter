# ImageCrop 图片裁剪

缩放、调整位置、生成方形 PNG。

<Demo name="crop" :height="435" />

::: details 查看完整示例源码
<<< @/../../packages/pro/examples/crop.demo.vue
:::

## 使用说明

使用 ImageCrop 的 size 设置输出边长，默认 512 像素，限制在 32 至 2048。输入支持 10 MB 以内的 PNG、JPEG、WebP。缩放范围为 1 至 4 倍。水平和垂直滑块可用方向键操作。当某一方向没有留白时，该方向不能平移。

确认后通过 @crop 返回 File，可交给 FileUpload 的 add([file]) 方法。所有裁剪都在浏览器内完成，示例只下载文件。
