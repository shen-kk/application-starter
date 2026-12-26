import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createProject } from '../scripts/create.mjs'
test('脚手架裁剪平台与功能，保留规则与独立的应用标识', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'kivo-'))
  try {
    const out = join(tmp, 'demo')
    const read = (f) => JSON.parse(readFileSync(join(out, f)))
    execFileSync(process.execPath, [
      'scripts/cli.mjs',
      out,
      '--yes',
      '--apps',
      'desktop,mobile',
      '--primary',
      '#be3541',
      '--disable',
      'assistant',
      '--minimal',
    ])
    const config = read('project.config.json')
    assert.equal(config.features.examples, false)
    assert.equal(config.features.assistant, false)
    assert.equal(config.primary, '#be3541')
    assert.equal(read('apps/desktop/src-tauri/tauri.conf.json').identifier, 'dev.example.demo')
    assert.equal(read('apps/mobile/manifest.json').name, 'demo')
    assert.ok(!existsSync(join(out, 'apps/admin')))
    assert.ok(existsSync(join(out, 'skills/create-page/SKILL.md')))
    assert.throws(() => createProject(join(tmp, 'bad'), 'app', ['admin'], { disable: ['unknown'] }))
    assert.ok(!existsSync(join(tmp, 'bad')))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
