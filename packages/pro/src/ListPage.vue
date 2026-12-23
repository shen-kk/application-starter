<script setup lang="ts">
import {
  toRefs,
  onMounted,
  onUnmounted,
  inject,
  defineAsyncComponent,
  computed,
  ref,
  watch,
} from 'vue'
import ListSearch from './ListSearch.vue'
import { VxeTable, VxeColumn } from './grid'
import {
  Package,
  ArrowUp,
  ArrowDown,
  Ellipsis,
  Search,
  Plus,
  RotateCw,
  Columns3,
  Rows3,
  Maximize2,
  Minimize2,
} from '@lucide/vue'
import { Button, Pagination, Spin, Checkbox, Popover, Toast } from '@kit/ui'
import type { Item } from '@kit/data'
import { tablePolicy, type ListSchema, type Operation, type ToolbarPlugin } from './index'
import { useColumns } from './useColumns'
import { useList } from './useList'
import './list.css'
const props = defineProps<{ schema: ListSchema; compact: boolean }>()
const emit = defineEmits<{ density: [] }>()
const schema = props.schema
const { state, data, busy, query, filters, error, search, reset, paginate, refresh, save, remove } =
  useList(schema, import.meta.env.VITE_API_BASE || '')
const { showSearch, expanded } = toRefs(state)
const { hidden, configurable, columns, exportColumns, toggle, move, restore } = useColumns(schema)
const Details = defineAsyncComponent(() => import('./RecordDetails.vue'))
const detail = ref(-1)
const checked = ref<string[]>([])
const selectedRows = computed(() =>
  data.value.items.filter((item) => checked.value.includes(item.id)),
)
watch(data, () => {
  checked.value = []
  detail.value = -1
})
function toggleRow(id: string) {
  checked.value = checked.value.includes(id)
    ? checked.value.filter((key) => key !== id)
    : [...checked.value, id]
}
function showDetail(row: Item) {
  detail.value = data.value.items.findIndex((item) => item.id === row.id)
}
function editDetail(row: Item) {
  detail.value = -1
  open('edit', row)
}
const frame = ref<HTMLElement>()
const narrow = ref(false)
const resizeObserver = new ResizeObserver(([entry]) => {
  narrow.value = entry.contentRect.width < 590
})
onMounted(() => {
  if (frame.value) resizeObserver.observe(frame.value)
})
onUnmounted(() => resizeObserver.disconnect())
const hasFilter = computed(
  () => !!query.q || !!query.status || Object.values(query.criteria).some(Boolean),
)
const colors = ['var(--primary)', 'var(--good)', 'var(--warn)', 'var(--muted)']
const cards = ['全部', ...schema.statuses].map((label, i) => ({
  label,
  status: schema.statuses[i - 1] ?? '',
  color: colors[i] ?? 'var(--muted)',
}))
const statusColors = new Map(cards.slice(1).map((card) => [card.status, card.color]))
const record = schema.record
function thumbnail(row: Item) {
  if (!record) return
  const src = record.thumbnails?.[row[record.titleKey]]
  return typeof src === 'string' ? src : undefined
}
const avatar = ['#3e67db', '#ae509d', '#008a7f', '#8458c7', '#b87b28', '#317da8']
const dialog = ref<'create' | 'edit' | 'delete' | ''>('')
const Editor = defineAsyncComponent(() => import('./ListEditor.vue'))
const full = ref(false)
const selected = ref<Item>()
function open(kind: 'create' | 'edit' | 'delete', row?: Item) {
  selected.value = row
  dialog.value = kind
}
const policy = inject(tablePolicy, { allowed: () => false, plugins: [] })
const can = (operation: Operation) => policy.allowed(schema.key, operation)
const actions = computed(() => policy.plugins.filter((p) => can(p.permission)))
const selectable = computed(() => actions.value.some((tool) => tool.selectionLabel))
const running = ref(false)
function toolLabel(tool: ToolbarPlugin) {
  return selectedRows.value.length && tool.selectionLabel ? tool.selectionLabel : tool.label
}
async function runTool(tool: ToolbarPlugin) {
  if (running.value || !can(tool.permission)) return
  running.value = true
  try {
    const selected = !!tool.selectionLabel && !!selectedRows.value.length
    await tool.run({
      schema,
      items: selected ? selectedRows.value : data.value.items,
      page: query.page,
      selected,
      columns: exportColumns.value,
    })
  } catch {
    Toast.error(tool.label + '失败，请重试')
  } finally {
    running.value = false
  }
}
function searchByStatus(i: number) {
  filters.status = cards[i].status
  search()
}
</script>
<template>
  <div
    ref="frame"
    class="list-frame"
    :class="{ expanded: full }"
    @keydown.esc="!dialog && (full = false)"
  >
    <ListSearch
      v-show="showSearch"
      v-model:expanded="expanded"
      :schema="schema"
      :filters="filters"
      @search="search"
      @reset="reset"
    />
    <section class="sheet">
      <div class="list-toolbar">
        <h1>{{ schema.title }}</h1>
        <Button v-if="can('create')" type="primary" @click="open('create')"
          ><Plus :size="16" />新增{{ schema.entity }}</Button
        >
        <div class="tools">
          <button
            :title="showSearch ? '隐藏搜索' : '显示搜索'"
            :aria-expanded="showSearch"
            :class="{ filtered: hasFilter && !showSearch }"
            @click="showSearch = !showSearch"
          >
            <Search />
          </button>
          <button
            v-for="tool in actions"
            :key="tool.id"
            :title="toolLabel(tool)"
            :disabled="running || busy || !data.items.length || error"
            @click="runTool(tool)"
          >
            <component :is="tool.icon" />
          </button>
          <button title="刷新" @click="refresh"><RotateCw /></button>
          <button title="切换表格密度" @click="emit('density')"><Rows3 /></button>
          <Popover trigger="click" title="显示列" placement="bottomRight"
            ><template #content>
              <div class="column-settings">
                <div v-for="(f, index) in configurable" :key="f.key">
                  <Checkbox :checked="!hidden.includes(f.key)" @change="toggle(f.key)">{{
                    f.label
                  }}</Checkbox>
                  <button
                    :title="'上移' + f.label"
                    :disabled="index === 0"
                    @click="move(index, -1)"
                  >
                    <ArrowUp :size="15" />
                  </button>
                  <button
                    :title="'下移' + f.label"
                    :disabled="index === configurable.length - 1"
                    @click="move(index, 1)"
                  >
                    <ArrowDown :size="15" />
                  </button>
                </div>
                <button class="restore-columns" @click="restore">恢复默认列</button>
              </div> </template
            ><button title="列设置"><Columns3 /></button
          ></Popover>
          <button :title="full ? '退出全屏' : '全屏表格'" @click="full = !full">
            <Minimize2 v-if="full" /><Maximize2 v-else />
          </button>
        </div>
      </div>
      <div class="metrics" aria-label="按状态筛选">
        <button
          v-for="(card, i) in cards"
          :key="card.status"
          :aria-pressed="query.status === card.status"
          @click="searchByStatus(i)"
        >
          {{ card.label }} <strong>{{ data.counts[i] ?? 0 }}</strong>
        </button>
      </div>
      <div class="grid-viewport">
        <Spin :spinning="busy">
          <div v-if="error" class="failure">
            数据加载失败 <Button @click="refresh">重试</Button>
          </div>
          <VxeTable
            v-else
            height="100%"
            auto-resize
            :data="data.items"
            :row-config="{ isHover: true, keyField: 'id' }"
            :cell-config="{ height: compact ? 48 : 62 }"
            :header-cell-config="{ height: 44 }"
            show-overflow="title"
            :tooltip-config="{ mode: 'title' }"
            border="inner"
            empty-text="没有匹配的记录"
          >
            <template #empty>
              <div class="empty-list">
                <span>{{ hasFilter ? '没有匹配的记录' : '暂无' + schema.entity + '记录' }}</span>
                <button v-if="hasFilter" @click="reset">清空筛选</button>
              </div>
            </template>
            <VxeColumn v-if="selectable" :width="44" align="center" :resizable="false">
              <template #header>
                <Checkbox
                  aria-label="全选当前页"
                  :disabled="busy || !data.items.length"
                  :indeterminate="checked.length > 0 && checked.length < data.items.length"
                  :checked="!!checked.length && checked.length === data.items.length"
                  @change="
                    checked =
                      checked.length === data.items.length ? [] : data.items.map((r) => r.id)
                  "
                />
              </template>
              <template #default="{ row }">
                <Checkbox
                  :aria-label="'选择 ' + row.name"
                  :disabled="busy"
                  :checked="checked.includes(row.id)"
                  @change="toggleRow(row.id)"
                />
              </template>
            </VxeColumn>
            <VxeColumn
              v-for="(field, position) in columns"
              :key="position + field.key"
              :field="field.key"
              :title="field.type === 'name' && record ? record.label : field.label"
              :min-width="field.min || 120"
            >
              <template #default="{ row }">
                <button
                  v-if="field.type === 'name' && record"
                  class="person record-link composite"
                  :title="'查看' + schema.entity + '详情'"
                  @click="showDetail(row)"
                >
                  <div class="thumbnail">
                    <Package :size="19" /><img
                      v-if="thumbnail(row)"
                      :key="thumbnail(row)"
                      :src="thumbnail(row)"
                      alt=""
                      @error="($event.target as HTMLImageElement).hidden = true"
                    />
                  </div>
                  <div>
                    <b>{{ row[record.titleKey] || '—' }}</b
                    ><small>{{ row.name }}</small>
                  </div>
                </button>
                <button
                  :title="'查看' + schema.entity + '详情'"
                  @click="showDetail(row)"
                  v-else-if="field.type === 'name' && row.email"
                  class="person record-link"
                >
                  <span
                    :style="{ '--tone': avatar[parseInt(row.id.slice(-2), 16) % avatar.length] }"
                    >{{ row.name.slice(0, 1) }}</span
                  >
                  <div>
                    <b>{{ row.name }}</b><small>{{ row.email }}</small>
                  </div>
                </button>
                <button
                  v-else-if="field.type === 'name'"
                  class="record-link"
                  :title="'查看' + schema.entity + '详情'"
                  @click="showDetail(row)"
                >
                  {{ row.name }}
                </button>
                <span
                  v-else-if="field.type === 'status'"
                  class="state"
                  :style="{ '--tone': statusColors.get(row.status) ?? 'var(--muted)' }"
                  >{{ row.status }}</span
                >
                <span class="currency" v-else-if="field.type === 'money'"
                  >¥{{
                    Number(row[field.key]).toLocaleString('zh-CN', { minimumFractionDigits: 2 })
                  }}</span
                >
                <span v-else :class="{ date: field.type === 'date' }">{{ row[field.key] }}</span>
              </template>
            </VxeColumn>
            <VxeColumn
              v-if="can('edit') || can('delete')"
              :key="narrow ? 'more' : 'actions'"
              title="操作"
              :width="narrow ? 65 : 124"
              fixed="right"
              ><template #default="{ row }">
                <Popover v-if="narrow" trigger="click" placement="left">
                  <template #content>
                    <button v-if="can('edit')" class="edit" @click="open('edit', row)">编辑</button>
                    <button v-if="can('delete')" class="remove" @click="open('delete', row)">
                      删除
                    </button>
                  </template>
                  <button class="row-more" :aria-label="'操作 ' + row.name">
                    <Ellipsis :size="18" />
                  </button>
                </Popover>
                <template v-else>
                  <button v-if="can('edit')" class="edit" @click="open('edit', row)">编辑</button
                  ><button v-if="can('delete')" class="remove" @click="open('delete', row)">
                    删除
                  </button>
                </template>
              </template></VxeColumn
            >
          </VxeTable>
        </Spin>
      </div>
      <footer>
        <span v-if="selectedRows.length" class="selection-count"
          >已选 {{ selectedRows.length }} 条 <button @click="checked = []">取消选择</button></span
        >
        <span v-else>共 {{ data.total }} 条记录</span
        ><Pagination
          :current="query.page"
          :page-size="query.size"
          :total="data.total"
          :responsive="true"
          show-less-items
          :show-size-changer="true"
          :page-size-options="['10', '20', '50', '100']"
          @change="paginate"
        />
      </footer>
    </section>
  </div>
  <Details
    v-if="detail >= 0"
    v-model="detail"
    :schema="schema"
    :rows="data.items"
    :editable="can('edit')"
    @edit="editDetail"
  />
  <Editor
    v-if="dialog && can(dialog)"
    :schema="schema"
    :kind="dialog"
    :row="selected"
    :save="save"
    :remove="remove"
    @close="dialog = ''"
  />
</template>
