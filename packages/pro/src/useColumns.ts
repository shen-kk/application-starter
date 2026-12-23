import { computed, ref, watch } from 'vue'
import type { ListSchema } from './index'
import { Toast } from '@kit/ui'

export function useColumns(schema: ListSchema) {
  const key = 'kit.cols.' + schema.key
  const initial = schema.fields.filter(
    (field) => field.type !== 'email' && field.key !== schema.record?.titleKey,
  )
  const movable = initial.filter((field) => field.key !== 'name')
  const keys = movable.map((field) => field.key)
  const hidden = ref<string[]>([])
  const order = ref([...keys])
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null')
    // Old projects stored only the array of hidden keys.
    const saved = Array.isArray(raw) ? raw : raw?.hidden
    if (Array.isArray(saved)) hidden.value = keys.filter((k) => saved.includes(k))
    if (Array.isArray(raw?.order)) {
      const valid: string[] = raw.order.filter((k: string) => keys.includes(k))
      order.value = [...new Set([...valid, ...keys])]
    }
  } catch {
    /* Invalid local preferences fall back to the schema. */
  }
  watch([hidden, order], () => {
    try {
      localStorage.setItem(key, JSON.stringify({ hidden: hidden.value, order: order.value }))
    } catch {
      Toast.error('无法将列设置保存到本机')
    }
  })
  const configurable = computed(() =>
    order.value.map((k) => movable.find((field) => field.key === k)!),
  )
  const columns = computed(() => [
    initial.find((f) => f.key === 'name')!,
    ...configurable.value.filter((f) => !hidden.value.includes(f.key)),
  ])
  const exportColumns = computed(() =>
    columns.value.flatMap((f) =>
      f.key === 'name'
        ? [
            f,
            ...schema.fields.filter(
              (other) => other.type === 'email' || other.key === schema.record?.titleKey,
            ),
          ]
        : [f],
    ),
  )
  function toggle(key: string) {
    hidden.value = hidden.value.includes(key)
      ? hidden.value.filter((k) => k !== key)
      : [...hidden.value, key]
  }
  function move(index: number, step: number) {
    const next = index + step
    if (next < 0 || next >= keys.length) return
    const copy = [...order.value]
    const [item] = copy.splice(index, 1)
    copy.splice(next, 0, item)
    order.value = copy
  }
  function restore() {
    order.value = [...keys]
    hidden.value = []
  }
  return { hidden, configurable, columns, exportColumns, toggle, move, restore }
}
