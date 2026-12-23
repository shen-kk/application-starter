import { onUnmounted, ref, reactive, inject } from 'vue'
import { makeSource, type Item, type Result } from '@kit/data'
import { listStates, type ListState, type ListSchema } from './index'
export function useList(schema: ListSchema, base: string) {
  const source = schema.source ?? makeSource(schema.key, schema.statuses, base)
  const states = inject(listStates, null)
  const state =
    states?.get(schema.key) ??
    reactive<ListState>({
      query: { q: '', status: '', criteria: {}, page: 1, size: 10 },
      filters: { q: '', status: '', criteria: {} },
      showSearch: window.innerHeight > 520,
      expanded: false,
    })
  states?.set(schema.key, state)
  const { query, filters } = state
  const data = ref<Result>({ total: 0, counts: [], items: [] })
  const busy = ref(false),
    error = ref(false)
  let active: AbortController | undefined
  onUnmounted(() => active?.abort())
  async function refresh() {
    active?.abort()
    const controller = (active = new AbortController())
    busy.value = true
    error.value = false
    try {
      const result = await source.list({ ...query }, controller.signal)
      if (controller.signal.aborted) return
      const last = Math.max(1, Math.ceil(result.total / query.size))
      if (query.page > last) {
        query.page = last
        await refresh()
        return
      }
      data.value = result
    } catch {
      if (!controller.signal.aborted) error.value = true
    } finally {
      if (!controller.signal.aborted) busy.value = false
    }
  }
  function search() {
    Object.assign(query, filters, { criteria: { ...filters.criteria }, page: 1 })
    return refresh()
  }
  function reset() {
    Object.assign(filters, { q: '', status: '', criteria: {} })
    return search()
  }
  function paginate(page: number, size: number) {
    query.page = query.size === size ? page : 1
    query.size = size
    return refresh()
  }
  async function save(item: Item, create: boolean) {
    await source.save(item)
    if (create) await reset()
    else await refresh()
  }
  async function remove(id: string) {
    await source.remove(id)
    await refresh()
  }
  void refresh()
  return {
    state,
    data,
    filters,
    query,
    busy,
    error,
    refresh,
    search,
    reset,
    paginate,
    save,
    remove,
  }
}
