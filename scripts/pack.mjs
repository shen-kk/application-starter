import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { zipSync } from 'fflate'
const dest = resolve('release/toolkit')
mkdirSync(dest, { recursive: true })
const work = mkdtempSync(join(tmpdir(), 'kivo-pack-'))
try {
  const tree = {}
  const files = execFileSync('git', [
    'ls-files',
    '-z',
    '--',
    'apps',
    'packages',
    'micro-apps',
    'scripts',
    'skills',
    '.cursor',
    'AGENTS.md',
    'CLAUDE.md',
    '.gitignore',
    '.prettierignore',
    '.prettierrc.json',
    'tsconfig.json',
    'pnpm-workspace.yaml',
    'turbo.json',
    'project.config.json',
    'package.json',
  ])
    .toString()
    .split('\0')
    .filter(Boolean)
  for (const path of files) {
    if (
      /^scripts\/(site|pack)|test-fixtures\/|(^|\/)\.env|\.(key|pem|p12|keystore|jks|mobileprovision)$/.test(
        path,
      )
    )
      continue
    const target = join(work, 'template', path)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(path, target)
    tree[path] = readFileSync(path)
  }
  writeFileSync(join(dest, 'template.zip'), zipSync(tree, { level: 3 }))
  writeFileSync(
    join(work, 'package.json'),
    JSON.stringify({
      name: 'create-kivo',
      version: '0.1.0',
      type: 'module',
      engines: { node: '>=24.14' },
      bin: { 'create-kivo': 'template/scripts/cli.mjs' },
      repository: 'https://github.com/shen-kk/Kivo',
      description: 'Kivo 多端应用项目生成器',
    }),
  )
  // npm excludes nested .gitignore files. Restore the template name at generation time.
  copyFileSync(join(work, 'template/.gitignore'), join(work, 'template/gitignore.txt'))
  execFileSync('npm', ['pack', '--ignore-scripts', '--pack-destination', dest], {
    cwd: work,
    stdio: ['ignore', 'inherit', 'pipe'],
    shell: process.platform === 'win32',
  })
} finally {
  rmSync(work, { recursive: true, force: true })
}
