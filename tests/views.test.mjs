import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createProject } from '../scripts/create.mjs'
import { generate } from '../scripts/generate.mjs'
import { checkView, checkViews } from '../scripts/views.mjs'
import { defineListPage } from '../packages/pro/src/index.ts'
import { search } from '../packages/data/src/index.ts'

test('裁剪后的后台仍可生成并检查商品页，支持自定义数据源', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-view-'))
  try {
    const root = createProject(join(dir, 'shop'), '商店', ['admin'])
    generate('products', '商品', root)
    const views = join(root, 'apps/admin/src/views')
    checkViews(views)
    const source = readFileSync(join(views, 'products.ts'), 'utf8')
    checkView(
      'products.ts',
      "import { source } from '../api/products'\n" +
        source.replace('defineListPage({', 'defineListPage({source,'),
    )
    assert.equal(
      readFileSync(join(root, 'scripts/views.mjs'), 'utf8'),
      readFileSync('scripts/views.mjs', 'utf8'),
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('标准列表拒绝手写模板、直接引用组件或样式、隐式执行渲染代码和路由冲突', () => {
  const file = 'users.ts'
  const code = readFileSync('apps/admin/test-fixtures/users.ts', 'utf8')
  assert.throws(() => checkView('users.vue', '<template><table /></template>'), /仅接收/)
  assert.throws(() => checkView('overview.ts', code), /保留/)
  assert.throws(() => checkView('orders.ts', code), /文件名/)
  for (const invalid of [
    "import { Table } from 'ant-design-vue'",
    "import { VxeTable } from 'vxe-table'",
    "import '../custom.css'",
    "import { style } from '../api/../custom.css'",
    "const lazy = import('@kit/ui')",
    "document.body.style.color = 'red'",
    "const render = () => h('table')",
    "export * from 'ant-design-vue'",
  ])
    assert.throws(() => checkView(file, invalid + '\n' + code), undefined, invalid)
  assert.throws(() => checkView(file, code.replace('fields: [', 'fields: [h("div"),')))
  assert.throws(() => checkView(file, code.replace('@kit/pro', '@kit/data')), /引入/)
})

test('状态列、表单选项与分组数量共用同一个字典，筛选只影响结果和分页', () => {
  const config = {
    key: 'products',
    title: '商品管理',
    entity: '商品',
    fields: [
      { key: 'name', label: '名称' },
      { key: 'status', label: '上架状态' },
    ],
  }
  for (const statuses of [
    ['在售'],
    ['在售', '下架'],
    ['在售', '待审核', '已下架', '草稿', '缺货'],
  ]) {
    const schema = defineListPage({ ...config, statuses })
    assert.equal(schema.fields[1].type, 'status')
    assert.deepEqual(schema.fields[1].options, statuses)
    const rows = statuses.flatMap((status) =>
      ['A', 'B'].map((name) => ({ id: name + status, name, status })),
    )
    const result = search(rows, statuses, { page: 2, size: 1, q: '', status: statuses.at(-1) })
    assert.equal(result.total, 2)
    assert.deepEqual(result.items, [rows.at(-1)])
    assert.deepEqual(result.counts, [rows.length, ...statuses.map(() => 2)])
  }
  for (const statuses of [[], [''], ['在售', '在售']])
    assert.throws(() => defineListPage({ ...config, statuses }), /状态/)
})
