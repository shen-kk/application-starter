<script setup lang="ts">
import { ref, watch } from 'vue'
import { Node } from '@tiptap/core'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  ImagePlus,
  Video,
  RemoveFormatting,
} from '@lucide/vue'
import FileUpload from './FileUpload.vue'
import { mediaTypes, safeUrl, type UploadedFile, type UploadHandler } from './upload'
const model = defineModel<string>({ default: '' })
const props = withDefaults(
  defineProps<{
    upload: UploadHandler
    disabled?: boolean
    placeholder?: string
    maxSize?: number
  }>(),
  { placeholder: '开始输入，或拖入图片和视频…', maxSize: 20 * 1024 * 1024 },
)
const emit = defineEmits<{
  busy: [value: boolean]
  error: [message: string]
  uploaded: [file: UploadedFile]
}>()
const uploader = ref<InstanceType<typeof FileUpload>>()
const busy = ref(false)
const tools = [
  {
    name: '加粗',
    key: 'bold',
    icon: Bold,
    run: () => editor.value?.chain().focus().toggleBold().run(),
  },
  {
    name: '斜体',
    key: 'italic',
    icon: Italic,
    run: () => editor.value?.chain().focus().toggleItalic().run(),
  },
  {
    name: '删除线',
    key: 'strike',
    icon: Strikethrough,
    run: () => editor.value?.chain().focus().toggleStrike().run(),
  },
  {
    name: '标题',
    key: 'heading',
    icon: Heading2,
    run: () => editor.value?.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    name: '无序列表',
    key: 'bulletList',
    icon: List,
    run: () => editor.value?.chain().focus().toggleBulletList().run(),
  },
  {
    name: '有序列表',
    key: 'orderedList',
    icon: ListOrdered,
    run: () => editor.value?.chain().focus().toggleOrderedList().run(),
  },
  {
    name: '引用',
    key: 'blockquote',
    icon: Quote,
    run: () => editor.value?.chain().focus().toggleBlockquote().run(),
  },
  {
    name: '清除格式',
    key: '',
    icon: RemoveFormatting,
    run: () => editor.value?.chain().focus().unsetAllMarks().clearNodes().run(),
  },
  { name: '撤销', key: '', icon: Undo2, run: () => editor.value?.chain().focus().undo().run() },
  { name: '重做', key: '', icon: Redo2, run: () => editor.value?.chain().focus().redo().run() },
]
function media(tag: 'img' | 'video') {
  return Node.create({
    name: tag === 'img' ? 'kitImage' : 'kitVideo',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes() {
      return { src: { default: '' }, alt: { default: '' } }
    },
    parseHTML() {
      return [
        { tag: tag + '[src]', getAttrs: (el) => (safeUrl(el.getAttribute('src')) ? {} : false) },
      ]
    },
    renderHTML({ node }) {
      const { src, alt } = node.attrs
      return tag === 'img'
        ? ['img', { src, alt }]
        : [
            'video',
            { src, alt, 'aria-label': alt, controls: '', playsinline: '', preload: 'metadata' },
          ]
    },
  })
}
function receive(list?: FileList | null) {
  if (!list?.length || props.disabled) return false
  uploader.value?.add(list)
  return true
}
const editor = useEditor({
  extensions: [
    StarterKit.configure({ heading: { levels: [2] }, link: { openOnClick: false } }),
    media('img'),
    media('video'),
  ],
  content: model.value,
  editable: !props.disabled,
  editorProps: {
    attributes: { role: 'textbox', 'aria-label': '正文', 'aria-multiline': 'true' },
    handlePaste: (_, e) => receive(e.clipboardData?.files),
    handleDrop: (_, e, __, moved) => !moved && receive(e.dataTransfer?.files),
  },
  onUpdate: ({ editor: e }) => {
    model.value = e.isEmpty ? '' : e.getHTML()
  },
})
watch(model, (value) => {
  const e = editor.value
  if (e && value !== e.getHTML() && !(e.isEmpty && !value))
    e.commands.setContent(value, { emitUpdate: false })
})
watch(
  () => props.disabled,
  (value) => editor.value?.setEditable(!value, false),
)
function insert(file: UploadedFile) {
  const e = editor.value
  if (!e || e.isDestroyed) return
  e.chain()
    .focus()
    .insertContent([
      {
        type: file.type.startsWith('image/') ? 'kitImage' : 'kitVideo',
        attrs: { src: file.url, alt: file.name },
      },
      { type: 'paragraph' },
    ])
    .run()
  emit('uploaded', file)
}
function pending(value: boolean) {
  busy.value = value
  emit('busy', value)
}
const picture = ref<HTMLInputElement>(),
  movie = ref<HTMLInputElement>()
function picked(event: Event) {
  const el = event.target as HTMLInputElement
  receive(el.files)
  el.value = ''
}
</script>
<template>
  <div class="kit-editor" :aria-busy="busy">
    <div v-if="!disabled" class="tools" role="group" aria-label="正文格式">
      <button
        v-for="item in tools"
        :key="item.name"
        type="button"
        :title="item.name"
        :aria-label="item.name"
        :aria-pressed="item.key ? editor?.isActive(item.key) : undefined"
        :disabled="
          !editor ||
          (item.name === '撤销' && !editor.can().undo()) ||
          (item.name === '重做' && !editor.can().redo())
        "
        @mousedown.prevent
        @click="item.run"
      >
        <component :is="item.icon" :size="17" />
      </button>
      <input
        ref="picture"
        hidden
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        @change="picked"
      />
      <input
        ref="movie"
        hidden
        type="file"
        multiple
        accept="video/mp4,video/webm"
        @change="picked"
      />
      <button type="button" title="上传图片" @mousedown.prevent @click="picture?.click()">
        <ImagePlus :size="17" />图片
      </button>
      <button type="button" title="上传视频" @mousedown.prevent @click="movie?.click()">
        <Video :size="17" />视频
      </button>
    </div>
    <div class="body">
      <span v-if="editor?.isEmpty && !disabled">{{ placeholder }}</span><EditorContent
        :editor="editor"
      />
    </div>
    <FileUpload
      ref="uploader"
      compact
      :disabled="disabled"
      :upload="upload"
      :max-size="maxSize"
      :max-count="6"
      :accept="mediaTypes"
      @success="insert"
      @error="emit('error', $event)"
      @busy="pending"
    />
    <div class="status">
      <span role="status">{{
        busy ? '媒体上传中…' : disabled ? '只读' : '可粘贴或拖入图片和视频'
      }}</span><span>{{ editor?.getText().trim().length ?? 0 }} 字</span>
    </div>
  </div>
</template>
<style scoped>
.kit-editor {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--ink);
  overflow: hidden;
}
.kit-editor:focus-within {
  border-color: var(--primary);
}
.tools,
.status {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  padding: 8px;
  background: var(--hover);
  border-bottom: 1px solid var(--line);
}
.tools button {
  display: flex;
  align-items: center;
  gap: 5px;
  border-radius: 6px;
  min-height: 34px;
  padding: 8px;
  font-size: 13px;
}
.tools button:disabled {
  opacity: 0.4;
}
.tools button:hover:enabled,
.tools button[aria-pressed='true'] {
  color: var(--primary);
  background: color-mix(in srgb, var(--primary) 10%, var(--surface));
}
.tools button:active:enabled {
  background: var(--line);
}
.body {
  position: relative;
}
.body > span {
  position: absolute;
  top: 16px;
  left: 16px;
  color: var(--muted);
  pointer-events: none;
  line-height: 1.75;
}
.body :deep(.tiptap) {
  min-height: 210px;
  max-height: 55vh;
  overflow: auto;
  overflow-wrap: anywhere;
  padding: 16px;
  line-height: 1.75;
  outline: none;
}
.body :deep(h2) {
  font-size: 1.4em;
  font-weight: 650;
}
.body :deep(ul) {
  list-style: disc;
  padding-left: 24px;
}
.body :deep(ol) {
  list-style: decimal;
  padding-left: 24px;
}
.body :deep(blockquote) {
  border-left: 3px solid var(--primary);
  padding-left: 12px;
  color: var(--muted);
}
.body :deep(a) {
  color: var(--primary);
  text-decoration: underline;
}
.body :deep(img),
.body :deep(video) {
  max-width: 100%;
  max-height: min(300px, 38vh);
  display: block;
  margin: 10px 0;
  border-radius: 8px;
}
.body :deep(.ProseMirror-selectednode) {
  outline: 2px solid var(--primary);
}
.status {
  border: 0;
  border-top: 1px solid var(--line);
  background: transparent;
  padding: 10px 14px;
  font-size: 12px;
  justify-content: space-between;
  color: var(--muted);
}
</style>
