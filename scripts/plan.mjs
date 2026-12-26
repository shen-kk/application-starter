export const apps = ['admin', 'website', 'desktop', 'mobile', 'mock', 'docs']
export function plan(directory, name, requested = apps, options, { read, save, copy }) {
  const selected = new Set(requested)
  if (!selected.size || [...selected].some((app) => !apps.includes(app)))
    throw Error('可选模块：' + apps.join(', '))
  const brand = { ...read('project.config.json'), name: name || directory, apps: [...selected] }
  if (options.primary) brand.primary = options.primary
  if (
    !brand.name.trim() ||
    /[\\/:*?"<>|\u0000-\u001f]/.test(brand.name) ||
    !/^#[0-9a-f]{6}$/i.test(brand.primary)
  )
    throw Error('检查应用名与主色')
  if (options.minimal) brand.features.examples = false
  for (const key of options.disable || []) {
    if (key === 'exportCsv') brand.plugins.exportCsv = false
    else if (Object.hasOwn(brand.features, key)) brand.features[key] = false
    else throw Error('未知选项 ' + key)
  }
  const folders = new Set()
  function visit(dir) {
    if (folders.has(dir)) return
    folders.add(dir)
    const manifest = read(dir + '/package.json')
    for (const dep of Object.keys(manifest.dependencies ?? {})) {
      if (dep.startsWith('@kit/')) visit('packages/' + dep.slice(5))
    }
  }
  for (const app of selected) visit('apps/' + app)
  const pkg = read('package.json')
  const slug =
    directory
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'my-app'
  pkg.name = slug
  const scripts = pkg.scripts
  delete scripts['create:project']
  delete scripts.test
  for (const id of ['cli', 'site', 'pack:cli']) delete scripts[id]
  delete pkg.devDependencies.fflate
  delete scripts['test:production']
  for (const key of Object.keys(scripts)) {
    const target = key.split(':')[1]?.replace('-web', '')
    if (apps.includes(target) && !selected.has(target)) delete scripts[key]
  }
  if (!selected.has('admin')) delete scripts['generate:page']
  if (!selected.has('desktop') && !selected.has('mobile')) delete scripts['micro:sync']
  const first = apps.find((k) => selected.has(k) && k !== 'mobile')
  if (!first) delete scripts['dev:all']
  scripts.dev = first
    ? 'pnpm dev:' + first + (first === 'desktop' ? '-web' : '')
    : 'node scripts/check.mjs'
  delete pkg.devDependencies['@playwright/test']
  scripts.check = 'pnpm typecheck && node scripts/check.mjs'
  const write = (file, value) => save(file, JSON.stringify(value, null, 2) + '\n')
  for (const file of [
    ...folders,
    '.gitignore',
    'pnpm-workspace.yaml',
    'tsconfig.json',
    'turbo.json',
    'AGENTS.md',
    'CLAUDE.md',
    '.cursor/rules',
    'skills',
    'scripts/toolkit.mjs',
    '.prettierrc.json',
    '.prettierignore',
    'scripts/check.mjs',
    ...(scripts['micro:sync'] ? ['scripts/micro.mjs', 'micro-apps'] : []),
    'scripts/brand.mjs',
    'scripts/plan.mjs',
    'scripts/types.d.ts',
    ...(selected.has('admin') ? ['scripts/generate.mjs', 'scripts/views.mjs'] : []),
  ]) {
    copy(file)
  }
  write('package.json', pkg)
  write('project.config.json', brand)
  if (selected.has('desktop')) {
    const file = 'apps/desktop/src-tauri/tauri.conf.json'
    const config = read(file)
    config.identifier = 'dev.example.' + slug
    write(file, config)
  }
  if (selected.has('mobile')) {
    const manifest = read('apps/mobile/manifest.json')
    manifest.appid = ''
    manifest['mp-weixin'].appid = ''
    write('apps/mobile/manifest.json', manifest)
  }
  applyBrand(read, save, brand)
  save(
    'README.md',
    '# ' +
      brand.name +
      '\n\n包含 ' +
      [...selected].join('、') +
      '。使用 Node 24.14+ 和 pnpm 11。运行 pnpm install 后，使用 pnpm check 检查工程。\n\n' +
      Object.keys(scripts)
        .filter((k) => k.startsWith('dev:'))
        .map((k) => '- `pnpm ' + k + '`')
        .join('\n') +
      '\n\n' +
      (selected.has('mobile') ? '移动端用 HBuilderX 5.31+ 打开 apps/mobile。\n' : '') +
      '发布前配置应用标识与服务地址。更换品牌请修改 project.config.json 并执行 pnpm brand:sync。\n',
  )
}
export function applyBrand(read, save, brand) {
  const { name, primary, desktopTitle } = brand
  const update = (file, fn) => {
    const data = read(file)
    fn(data)
    save(file, JSON.stringify(data, null, 2) + '\n')
  }
  if (brand.apps.includes('desktop'))
    update('apps/desktop/src-tauri/tauri.conf.json', (c) => {
      c.productName = name === '应用模板' ? '桌面应用' : name
      c.app.windows[0].title = name === '应用模板' ? desktopTitle : name + ' · ' + desktopTitle
    })
  if (brand.apps.includes('mobile')) {
    update('apps/mobile/manifest.json', (c) => {
      c.name = name
    })
    update('apps/mobile/pages.json', (c) => {
      c.pages[0].style.navigationBarTitleText = name === '应用模板' ? '系统设置' : name
    })
    save(
      'apps/mobile/brand.ts',
      '// 由 pnpm brand:sync 生成\nexport const name = ' +
        JSON.stringify(name) +
        '\nexport const primary = ' +
        JSON.stringify(primary) +
        '\n',
    )
  }
}
