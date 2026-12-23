<script setup lang="ts">
import { ref, onBeforeUnmount, watch } from 'vue'
import Button from 'ant-design-vue/es/button'
const props = withDefaults(defineProps<{ size?: number; disabled?: boolean }>(), { size: 512 })
const emit = defineEmits<{ crop: [file: File] }>()
const canvas = ref<HTMLCanvasElement>(),
  input = ref<HTMLInputElement>()
const zoom = ref(1),
  x = ref(0),
  y = ref(0),
  ready = ref(false),
  busy = ref(false),
  error = ref('')
let source: HTMLImageElement | undefined,
  url = '',
  version = 0
function reset() {
  x.value = y.value = 0
  zoom.value = 1
}
function draw() {
  const c = canvas.value,
    img = source
  if (!c || !img) return
  const size = Math.min(2048, Math.max(32, Math.round(props.size) || 512))
  if (c.width !== size || c.height !== size) c.width = c.height = size
  const side = Math.min(img.naturalWidth, img.naturalHeight) / zoom.value
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  ctx.drawImage(
    img,
    ((img.naturalWidth - side) * (x.value + 100)) / 200,
    ((img.naturalHeight - side) * (y.value + 100)) / 200,
    side,
    side,
    0,
    0,
    size,
    size,
  )
}
watch([zoom, x, y, () => props.size], draw)
async function pick() {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  const current = ++version
  ready.value = false
  error.value = ''
  source = undefined
  URL.revokeObjectURL(url)
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10485760) {
    error.value = '请选择 10 MB 以内的 PNG、JPEG 或 WebP 图片'
    return
  }
  busy.value = true
  try {
    const img = new Image()
    img.src = url = URL.createObjectURL(file)
    await img.decode()
    if (current !== version) return
    source = img
    reset()
    ready.value = true
    draw()
  } catch {
    error.value = '无法读取图片，请重新选择'
  } finally {
    busy.value = false
  }
}
function crop() {
  if (!canvas.value || !ready.value || busy.value) return
  busy.value = true
  const current = version
  canvas.value.toBlob((blob) => {
    if (current !== version) return
    busy.value = false
    if (blob) emit('crop', new File([blob], 'crop.png', { type: 'image/png' }))
    else error.value = '生成图片失败，请重试'
  }, 'image/png')
}
onBeforeUnmount(() => {
  version++
  URL.revokeObjectURL(url)
})
</script>
<template>
  <div class="kit-crop">
    <input ref="input" type="file" hidden accept="image/png,image/jpeg,image/webp" @change="pick" />
    <canvas v-show="ready" ref="canvas" aria-label="方形裁剪预览" />
    <div>
      <Button :disabled="disabled || busy" @click="input?.click()">{{
        ready ? '重新选择' : '选择图片'
      }}</Button>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="!ready">{{ busy ? '正在解码…' : '支持 PNG、JPEG、WebP，最大 10 MB' }}</p>
      <fieldset v-else :disabled="disabled || busy">
        <label>缩放<input type="range" min="1" max="4" step=".01" v-model.number="zoom" /></label>
        <label>水平<input type="range" min="-100" max="100" v-model.number="x" /></label>
        <label>垂直<input type="range" min="-100" max="100" v-model.number="y" /></label>
        <Button @click="reset" :disabled="disabled || busy">重置</Button>
        <Button type="primary" :disabled="disabled" :loading="busy" @click="crop">确认裁剪</Button>
      </fieldset>
    </div>
  </div>
</template>
<style scoped>
.kit-crop {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  align-items: center;
}
canvas {
  width: min(100%, 220px);
  height: auto;
  border-radius: var(--radius);
  background: var(--bg);
}
fieldset {
  border: 0;
  padding: 0;
  margin: 12px 0;
  min-width: 0;
}
label {
  display: flex;
  gap: 12px;
  align-items: center;
  margin: 12px 0;
}
input {
  accent-color: var(--primary);
}
button + button {
  margin-left: 8px;
}
p {
  color: var(--muted);
  margin-top: 8px;
  font-size: 13px;
}
p[role='alert'] {
  color: var(--bad);
}
</style>
