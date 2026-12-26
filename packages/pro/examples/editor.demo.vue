<script setup lang="ts">
import { ref } from 'vue'
import { RichEditor, CopyButton } from '@kit/ui'
import { useDemoUpload } from './useDemoUpload'
const { upload, remote } = useDemoUpload()
const html = ref('<h2>使用说明</h2><p>选中文字设置格式，或在下方插入图片和视频。</p>')
const busy = ref(false),
  readonly = ref(false)
</script>
<template>
  <section class="demo-block">
    <div class="demo-buttons">
      <label><input v-model="remote" :disabled="busy" type="checkbox" />上传到本机 Mock</label
      ><label><input v-model="readonly" :disabled="busy" type="checkbox" />只读</label>
    </div>
    <RichEditor v-model="html" :upload="upload" :disabled="readonly" @busy="busy = $event" />
    <output>{{ remote ? '上传至本机 3001 端口，文件临时保存' : '仅本页预览，刷新后失效' }}</output>
    <details>
      <summary>查看 HTML</summary>
      <CopyButton :text="html" /><output>{{ html }}</output>
    </details>
  </section>
</template>
