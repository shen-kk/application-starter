import { readFileSync, writeFileSync, existsSync, mkdtempSync, cpSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
const [mode, id, value] = process.argv.slice(2)
const file = 'project.config.json'
const config = JSON.parse(readFileSync(file, 'utf8'))
if (mode === 'plugins') {
  const map = { ...config.features, ...config.plugins }
  if (id) {
    if (!Object.hasOwn(map, id) || !['on', 'off'].includes(value))
      throw Error('用法 pnpm plugins editor on')
    const group = Object.hasOwn(config.plugins, id) ? config.plugins : config.features
    group[id] = value === 'on'
    writeFileSync(file, JSON.stringify(config, null, 2) + '\n')
    console.log('已更新配置，重启开发服务生效。助手开关为新用户默认值。')
  } else console.table(map)
} else if (mode === 'upgrade') {
  if (!id) throw Error('请指定新版 Kivo 源码目录')
  const next = resolve(id)
  if (!existsSync(join(next, 'project.config.json'))) throw Error('未找到新版源码')
  const temp = mkdtempSync(join(tmpdir(), 'kivo-diff-'))
  try {
    for (const name of ['design', 'ui', 'data', 'pro']) {
      const folder = 'packages/' + name + '/src'
      if (!existsSync(folder)) continue
      for (const [to, from] of [
        ['local', resolve(folder)],
        ['upstream', join(next, folder)],
      ])
        cpSync(from, join(temp, to, name), { recursive: true })
    }
    if (!existsSync(join(temp, 'local'))) console.log('当前项目未选用共享组件包')
    else
      try {
        execFileSync('git', ['diff', '--no-index', '--stat', 'local', 'upstream'], {
          cwd: temp,
          stdio: 'inherit',
        })
      } catch (e) {
        if (e.status !== 1) throw e
      }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  console.log('只读对比完成，未覆盖本地文件。')
} else if (mode === 'apply') {
  if (!id || !value) throw Error('用法 pnpm upgrade:apply 旧版源码目录 新版源码目录')
  if (execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim())
    throw Error('请先提交本地改动')
  const temp = mkdtempSync(join(tmpdir(), 'kivo-update-'))
  try {
    for (const name of ['design', 'ui', 'data', 'pro']) {
      const dir = 'packages/' + name + '/src'
      if (!existsSync(dir)) continue
      for (const [key, root] of [
        ['old', id],
        ['new', value],
      ]) {
        if (!existsSync(join(root, 'project.config.json'))) throw Error('请提供完整的模板源码')
        cpSync(join(root, dir), join(temp, key, dir), { recursive: true })
      }
    }
    if (!existsSync(join(temp, 'old'))) throw Error('此项目没有共享源码需要升级')
    let patch
    try {
      execFileSync('git', ['diff', '--no-index', '--binary', 'old', 'new'], {
        cwd: temp,
        maxBuffer: 64000000,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (e) {
      if (e.status !== 1) throw e
      patch = e.stdout
    }
    if (patch) {
      for (const extra of [['--check'], []])
        execFileSync('git', ['apply', '-p2', ...extra], {
          input: patch,
          stdio: ['pipe', 'inherit', 'inherit'],
        })
      console.log('已应用组件差异，请核对 git diff 和依赖，运行 pnpm check 与 pnpm build。')
    } else console.log('共享源码没有变化')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
