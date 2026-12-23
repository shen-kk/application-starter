import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generate } from '../scripts/generate.mjs'
import { seed, search, userStatuses, save } from '../packages/data/src/index.ts'
test('查询、状态筛选、分页和新增共用同一个数据契约', () => {
  const rows = seed('users')
  const query = { q: '', status: '', page: 2, size: 10 }
  const page = search(rows, userStatuses, query)
  assert.equal(page.items[0].id, rows[10].id)
  assert.equal(page.total, 128)
  assert.equal(
    page.counts.slice(1).reduce((a, b) => a + b),
    128,
  )
  save(rows, { id: 'test', name: '演示', status: '正常' })
  save(rows, { id: 'test', name: '演示更新', status: '正常' })
  const hit = search(rows, userStatuses, { ...query, page: 1, q: '演示' })
  assert.equal(hit.total, 1)
  assert.equal(hit.items[0].name, '演示更新')
  assert.equal(search(rows, userStatuses, { ...query, q: '演示', status: '已停用' }).total, 0)
})
test('生成器仅写配置，拒绝重复文件与路径穿越', () => {
  const root = mkdtempSync(join(tmpdir(), 'kit-'))
  try {
    mkdirSync(join(root, 'apps/admin/src/views'), { recursive: true })
    generate('products', '商品', root)
    const contents = readFileSync(join(root, 'apps/admin/src/views/products.ts'), 'utf8')
    assert.match(contents, /defineListPage/)
    assert.doesNotMatch(contents, /style|vxe-table/)
    assert.throws(() => generate('products', '覆盖', root))
    assert.throws(() => generate('../escape', '越界', root))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
import { createProject } from '../scripts/create.mjs'
import { existsSync } from 'node:fs'
test('按端裁剪，品牌传递，拒绝覆盖已有工程', () => {
  const root = mkdtempSync(join(tmpdir(), 'kit-project-'))
  try {
    const output = join(root, 'store')
    createProject(output, '商店', ['admin'])
    const file = (p) => join(output, p)
    assert.equal(JSON.parse(readFileSync(file('project.config.json'))).name, '商店')
    for (const p of [
      'packages/ui',
      'packages/pro',
      'packages/design',
      'packages/data',
      'apps/admin/src/views/users.ts',
    ])
      assert.ok(existsSync(file(p)))
    for (const p of [
      'apps/admin/node_modules',
      'apps/admin/dist',
      'apps/mobile',
      'apps/desktop',
      'apps/website',
    ])
      assert.ok(!existsSync(file(p)))
    assert.throws(() => createProject(output, '再次生成'))
    const mobile = createProject(join(root, 'phone'), '随身助手', ['mobile'])
    assert.equal(
      JSON.parse(readFileSync(join(mobile, 'apps/mobile/manifest.json'))).name,
      '随身助手',
    )
    assert.ok(!existsSync(join(mobile, 'packages/ui')))
    assert.throws(() => createProject(join(root, 'unknown'), '未知', ['unknown']))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

import { defaults as mobileDefaults, decodeSettings, options } from '../apps/mobile/settings.ts'
test('移动端只保留设置入口，损坏、未知和错误类型的偏好回退到默认值', () => {
  const pages = JSON.parse(readFileSync('apps/mobile/pages.json', 'utf8')).pages
  assert.deepEqual(
    pages.map((p) => p.path),
    ['pages/index/index'],
  )
  assert.equal(new Set(options.map((o) => o.key)).size, Object.keys(mobileDefaults).length)
  assert.deepEqual(decodeSettings('{'), mobileDefaults)
  assert.deepEqual(decodeSettings('{"dark":true,"extra":"ignored","compact":"yes"}'), {
    ...mobileDefaults,
    dark: true,
  })
  const saved = { dark: true, hints: false, large: true, compact: true }
  assert.deepEqual(decodeSettings(JSON.stringify(saved)), saved)
})
