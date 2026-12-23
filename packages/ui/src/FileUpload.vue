<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount, computed, shallowReactive } from 'vue'
import { CloudUpload, FileText, Film, X, RotateCw } from '@lucide/vue'
import FilePreview from './FilePreview.vue'
import { accepts, safeUrl, fileSize, type UploadHandler, type UploadedFile } from './upload'
const files = defineModel<UploadedFile[]>({ default: () => [] })
const props = withDefaults(
  defineProps<{
    upload: UploadHandler
    accept?: string
    maxSize?: number
    maxCount?: number
    disabled?: boolean
    compact?: boolean
  }>(),
  { accept: '', maxSize: 20 * 1024 * 1024, maxCount: 5 },
)
const emit = defineEmits<{
  success: [file: UploadedFile]
  remove: [file: UploadedFile]
  error: [message: string]
  busy: [value: boolean]
}>()
type Job = { file: File; id: number; percent: number; error: string; ctrl?: AbortController }
const jobs = shallowReactive<Job[]>([])
let sequence = 0
const input = ref<HTMLInputElement>(),
  preview = ref<UploadedFile>(),
  open = ref(false),
  dragging = ref(false),
  warning = ref('')
const full = computed(
  () => (props.compact ? 0 : files.value.length) + jobs.length >= props.maxCount,
)
const formats = computed(() =>
  props.accept
    .split(',')
    .map((raw) => {
      const rule = raw.trim()
      if (rule === 'text/plain') return 'TXT'
      if (rule.endsWith('/*')) return rule
      return (rule.split('/').pop() || '').replace(/^\./, '').toUpperCase()
    })
    .join(' · '),
)
let publishing = Promise.resolve()
function report(msg: string) {
  warning.value = msg
  emit('error', msg)
}
function update() {
  emit(
    'busy',
    jobs.some((j) => !!j.ctrl),
  )
}
function cancel(job: Job) {
  warning.value = ''
  job.ctrl?.abort()
  const i = jobs.indexOf(job)
  if (i !== -1) jobs.splice(i, 1)
  update()
}
async function run(job: Job) {
  const ctrl = new AbortController()
  job.ctrl = ctrl
  job.error = ''
  job.percent = 0
  update()
  try {
    const url = await props.upload(job.file, {
      signal: ctrl.signal,
      progress: (n) => {
        if (!ctrl.signal.aborted) job.percent = Math.max(0, Math.min(99, Math.round(n)))
      },
    })
    if (ctrl.signal.aborted) return
    if (!safeUrl(url)) throw Error('文件地址无效')
    const { name, type, size } = job.file
    const result = { name, type, size, url }
    publishing = publishing.then(async () => {
      if (ctrl.signal.aborted) return
      if (!props.compact) files.value = [...files.value, result]
      jobs.splice(jobs.indexOf(job), 1)
      emit('success', result)
      await nextTick()
    })
    await publishing
  } catch (e) {
    if (ctrl.signal.aborted) return
    job.error = e instanceof Error ? e.message : '上传失败'
    emit('error', job.error)
  } finally {
    job.ctrl = undefined
    update()
  }
}
function add(list: FileList | File[]) {
  if (props.disabled) return
  warning.value = ''
  for (const file of Array.from(list)) {
    if (full.value) {
      report('最多可上传 ' + props.maxCount + ' 个文件')
      break
    }
    if (!accepts(file, props.accept)) {
      report(file.name + ' 格式不支持')
      continue
    }
    if (!file.size || file.size > props.maxSize) {
      report(file.name + ' 为空或超过 ' + fileSize(props.maxSize))
      continue
    }
    const job = shallowReactive<Job>({ file, id: ++sequence, percent: 0, error: '' })
    jobs.push(job)
    void run(job)
  }
}
function choose() {
  input.value?.click()
}
function changed() {
  if (input.value?.files) {
    add(input.value.files)
    input.value.value = ''
  }
}
function drop(e: DragEvent) {
  dragging.value = false
  if (e.dataTransfer) add(e.dataTransfer.files)
}
function view(file: UploadedFile) {
  preview.value = file
  open.value = true
}
function remove(file: UploadedFile, i: number) {
  files.value = files.value.filter((_, n) => i !== n)
  warning.value = ''
  emit('remove', file)
}
defineExpose({ add, choose })
onBeforeUnmount(() => jobs.forEach((j) => j.ctrl?.abort()))
</script>
<template>
  <div
    class="kit-upload"
    :class="{ compact }"
    @dragover.prevent="dragging = !disabled"
    @dragleave="dragging = false"
    @drop.prevent="drop"
  >
    <input
      ref="input"
      type="file"
      hidden
      :disabled="disabled"
      :accept="accept"
      :multiple="maxCount > 1"
      @change="changed"
    />
    <button
      v-if="!compact"
      class="drop"
      type="button"
      :class="{ dragging }"
      :disabled="disabled || full"
      @click="choose"
    >
      <CloudUpload :size="28" /><b>{{ full ? '已达到上传上限' : '选择文件或拖放到这里' }}</b
      ><small>最多 {{ maxCount }} 个文件 · 单个不超过 {{ fileSize(maxSize) }}</small
      ><small v-if="accept">{{ formats }}</small>
    </button>
    <p v-if="warning" role="alert">{{ warning }}</p>
    <div v-for="job in jobs" :key="job.id" class="file">
      <FileText :size="20" />
      <div>
        <b>{{ job.file.name }}</b><small v-if="job.error" role="alert">{{ job.error }}</small
        ><progress v-else :aria-label="job.file.name" :value="job.percent" max="100" />
      </div>
      <button
        v-if="job.error"
        type="button"
        :disabled="disabled"
        :aria-label="'重试 ' + job.file.name"
        @click="run(job)"
      >
        <RotateCw :size="16" />重试</button
      ><span v-else>{{ job.percent }}%</span>
      <button type="button" :aria-label="'取消 ' + job.file.name" @click="cancel(job)">
        <X :size="17" />
      </button>
    </div>
    <template v-if="!compact">
      <div v-for="(file, i) in files" :key="i + file.url" class="file">
        <img
          v-if="file.type.startsWith('image/') && safeUrl(file.url)"
          :src="file.url"
          alt=""
        /><Film v-else-if="file.type.startsWith('video/')" /><FileText v-else />
        <button class="view" type="button" @click="view(file)">
          <b>{{ file.name }}</b><small>{{ fileSize(file.size) }} · 预览</small>
        </button>
        <button
          type="button"
          :disabled="disabled"
          :aria-label="'移除 ' + file.name"
          @click="remove(file, i)"
        >
          <X :size="17" />
        </button>
      </div>
      <FilePreview v-model:open="open" :file="preview" />
    </template>
  </div>
</template>
<style scoped>
.kit-upload {
  min-width: 0;
  color: var(--ink);
  overflow-wrap: anywhere;
}
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border-radius: 8px;
}
button:hover:enabled,
.dragging {
  color: var(--primary);
  background: var(--hover);
  border-color: var(--primary);
}
button:active:enabled {
  background: var(--accent-bg, var(--bg));
}
button:disabled {
  opacity: 0.55;
}
.drop {
  width: 100%;
  flex-direction: column;
  border: 1px dashed var(--subtle);
  background: var(--hover);
  padding: 24px 12px;
  border-radius: var(--radius);
}
.drop svg {
  color: var(--primary);
}
.file {
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid var(--line);
  padding: 8px 4px;
}
.file > div,
.view {
  flex: 1;
  min-width: 0;
}
.view {
  display: block;
  text-align: left;
}
.file img {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 8px;
}
small,
b {
  display: block;
}
b {
  font-weight: 550;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
small {
  font-size: 12px;
  color: var(--muted);
}
[role='alert'] {
  color: var(--bad);
  padding: 6px;
  font-size: 13px;
}
progress {
  width: 100%;
  height: 6px;
  accent-color: var(--primary);
}
</style>
