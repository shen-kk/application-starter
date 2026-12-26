import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith('登录')) return
  await page.addInitScript(() => {
    if (['5173', '4183'].includes(location.port) && !sessionStorage.getItem('kit.demo.identity'))
      sessionStorage.setItem('kit.demo.identity', 'admin')
  })
})
test('生产包直接进入列表，工作台和编辑器按需加载', async ({ page }) => {
  const failures: string[] = [],
    urls: string[] = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('request', (req) => urls.push(req.url()))
  await page.goto('/demo-data')
  await expect(page.getByText('共 13 条记录')).toBeVisible()
  expect(
    urls.some((path) =>
      /\/(Overview|Settings|ListEditor|scene|three-core|three-webgl)-/.test(path),
    ),
  ).toBe(false)
  await page.getByText('新增商品', { exact: true }).click()
  await expect(page.getByPlaceholder('请输入商品名称')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByTitle('工作台').click()
  await expect(page.locator('main svg path').first()).toBeAttached()
  await page.getByTitle('配置外观').click()
  await expect(page.getByText('界面圆角')).toBeVisible()
  expect(failures).toEqual([])
})
test('工作台直达时不预载表格引擎', async ({ page }) => {
  const urls: string[] = []
  page.on('request', (r) => urls.push(r.url()))
  await page.goto('/overview')
  await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
  expect(urls.some((url) => url.includes('/grid-'))).toBe(false)
})
test('官网预览岛可切换订单，窄屏无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('http://127.0.0.1:4184', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '订单管理' }).click()
  await expect(page.getByText('MO202600001')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('桌面端产物和 Nitro 产物可独立运行', async ({ page, request }) => {
  await page.goto('http://127.0.0.1:4186')
  await expect(page.getByRole('heading', { name: '系统设置' })).toBeVisible()
  const res = await request.get('http://127.0.0.1:4185/api/orders?size=2')
  expect((await res.json()).items.length).toBe(2)
})

test('组件文档的 15 个示例独立运行，含实际表单校验与表格', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const root = 'http://127.0.0.1:4187/components/'
  await page.goto(root)
  await expect(page.locator('.component-catalog a')).toHaveCount(17)
  for (const [demo, label] of [
    ['crop', '选择图片'],
    ['excel', '导入 Excel'],
    ['selection', '所属团队'],
    ['organize', '显示顺序'],
    ['conditional', '预览提交数据'],
    ['editor', '使用说明'],
    ['upload', '选择文件或拖放到这里'],
    ['utility', '发布内容'],
    ['form', '保存'],
    ['modal', '编辑名称'],
    ['delete', '删除记录'],
    ['search', '展开'],
    ['theme', '切换圆角'],
    ['controls', '预览'],
    ['table', '新增商品'],
  ]) {
    await page.goto(root + demo + '.html')
    const frame = page.frameLocator('iframe')
    await expect(frame.getByText(label, { exact: true }).first()).toBeVisible()
    await page.locator('details summary').first().click()
    await expect(page.locator('details pre').first()).toContainText('import')
    if (demo === 'form') {
      await frame.getByRole('button', { name: '保存' }).click()
      await expect(frame.getByText('请输入订单编号')).toBeVisible()
    }
    if (demo === 'table') {
      await expect(frame.getByText('共 13 条记录')).toBeVisible()
      await frame.getByText('新增商品', { exact: true }).click()
      await expect(frame.getByPlaceholder('请输入商品名称')).toBeVisible()
    }
  }
  expect(errors).toEqual([])
})

test('登录小象会捂眼、偷看、接受摸头，错误密码留在登录页', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /shader|webgl/i.test(msg.text())) failures.push(msg.text())
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Capture the initial GPU frame before a slow host automatically switches to sprites.
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  const mascot = page.getByRole('button', { name: '摸摸小象' })
  const initial = await page.waitForFunction(
    () => {
      const canvas = document.querySelector<HTMLCanvasElement>(
        '.visual[data-renderer="webgl"] canvas',
      )
      return canvas?.clientWidth
        ? { mode: canvas.parentElement?.dataset.renderer, ratio: canvas.width / canvas.clientWidth }
        : null
    },
    undefined,
    { timeout: 15000 },
  )
  const gpu = await initial.jsonValue()
  expect(gpu.mode).toBe('webgl')
  expect(gpu.ratio).toBeGreaterThanOrEqual(1.99)
  await expect(page.locator('#account')).toHaveValue('')
  await expect(page.locator('#password')).toHaveValue('')
  await expect(page.locator('form')).not.toContainText(/演示|123456|系统管理员|示例/)
  await page.locator('#account').fill('admin')
  const password = page.getByLabel('密码', { exact: true })
  const pose = (name: string) => expect(mascot).toHaveAttribute('data-pose', name)
  await expect(mascot).toBeEnabled({ timeout: 15000 })
  await pose('idle')
  const first = await mascot.screenshot()
  await expect.poll(async () => first.equals(await mascot.screenshot())).toBe(false)
  await mascot.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(mascot).toHaveAttribute('data-renderer', 'frames')
  await mascot.click()
  await pose('happy')
  await password.fill('123')
  await pose('hide')
  await pose('peek')
  await password.fill('1234')
  await pose('hide')
  await page.getByRole('button', { name: '显示密码' }).click()
  await pose('peek')
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: '隐藏密码' }).click()
  await expect(password).toHaveAttribute('type', 'password')
  await password.press('Enter')
  await expect(page.getByText('账号或密码错误，请重新输入')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
  await password.fill('123456')
  await mascot.press('Enter')
  await pose('happy')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(mascot).toHaveAttribute('data-renderer', 'paused')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
  expect(failures).toEqual([])
})
test('登录页窄屏触控可输入访客账号与密码', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto('http://127.0.0.1:4183/login')
    const mascot = page.getByRole('button', { name: '摸摸小象' })
    await mascot.tap()
    await expect(mascot).toHaveAttribute('data-pose', 'happy')
    await page.locator('#account').fill('viewer')
    await page.getByLabel('密码', { exact: true }).fill('123456')
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 390)
    await page.getByRole('button', { name: '登录', exact: true }).tap()
    await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
    await expect(page.getByText('新增用户')).toHaveCount(0)
  } finally {
    await page.close()
  }
})

test('官网预览跟随鼠标，减少动态效果时保持平面', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('http://127.0.0.1:4184', { waitUntil: 'networkidle' })
  const frame = page.locator('.stage')
  await frame.hover({ position: { x: 60, y: 105 } })
  await expect
    .poll(() => frame.evaluate((el) => el.style.getPropertyValue('--pitch')))
    .toMatch(/deg$/)
  await expect(frame.locator('.demo')).not.toHaveCSS('transform', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(frame.locator('.demo')).toHaveCSS('transform', 'none')
})

test('登录页减少动态效果时保留静态高清图，仍可正常登录', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/overview', { waitUntil: 'networkidle' })
  await expect(page.locator('.visual')).toHaveAttribute('data-renderer', 'paused')
  await expect(page.locator('.still-mascot')).toHaveJSProperty('naturalWidth', 1024)
  await expect(page.getByText('播放小象动画')).toHaveCount(0)
  await page.locator('#account').fill('admin')
  await page.locator('#password').fill('123456')

  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
  await expect(page.locator('.visual')).toHaveAttribute('data-renderer', 'paused')
})

test('登录页关闭后台动效且没有 WebGL 时仍自动播放连续动作', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'kit.prefs',
      JSON.stringify({ mode: 'light', primary: '#3264ed', animation: false }),
    )
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, canvas, args) {
        return args[0] === 'webgl2' ? null : Reflect.apply(target, canvas, args)
      },
    })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/login')
  const mascot = page.locator('.visual')
  await expect(mascot).toHaveAttribute('data-renderer', 'frames')
  const frames = mascot.locator('.frames')
  const first = await frames.screenshot()
  await expect.poll(async () => first.equals(await frames.screenshot())).toBe(false)
  await page.getByLabel('密码', { exact: true }).fill('123')
  await expect(mascot).toHaveAttribute('data-pose', 'hide')
  await expect(frames).toHaveCSS('background-position', '100% 100%')
  await expect(mascot).toHaveAttribute('data-pose', 'peek')
  await mascot.click()
  await expect(mascot).toHaveAttribute('data-pose', 'happy')
})

test('富文本上传并回读真实图片和视频，切换只读并保留 HTML', async ({ page }) => {
  await page.route('http://127.0.0.1:3001/api/files**', (route) =>
    route.continue({ url: route.request().url().replace(':3001/', ':4185/') }),
  )
  await page.goto('http://127.0.0.1:4187/examples.html?demo=editor')
  await page.getByLabel('上传到本机 Mock').check()
  const content = page.locator('.tiptap')
  await content.click()
  await page.keyboard.press('ControlOrMeta+End')
  const data = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 120
    canvas.height = 72
    const g = canvas.getContext('2d')!
    g.fillStyle = '#3567e1'
    g.fillRect(0, 0, 120, 72)
    const stream = canvas.captureStream(15)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
    const chunks: Blob[] = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    const done = new Promise<void>((resolve) => (recorder.onstop = () => resolve()))
    recorder.start()
    for (let i = 0; i < 6; i++) {
      g.fillStyle = '#fff'
      g.fillRect(8 + i * 14, 28, 10, 12)
      await new Promise((r) => setTimeout(r, 75))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach((track) => track.stop())
    return {
      video: Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer())),
      picture: canvas.toDataURL().split(',')[1],
    }
  })
  const inputs = page.locator('.tools input[type=file]')
  await inputs.first().setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from(data.picture, 'base64'),
  })
  await expect(content.locator('img')).toHaveJSProperty('naturalWidth', 120)
  await inputs
    .last()
    .setInputFiles({ name: 'sample.webm', mimeType: 'video/webm', buffer: Buffer.from(data.video) })
  const video = content.locator('video')
  await expect(video).toHaveJSProperty('videoWidth', 120)
  await video.evaluate(async (el) => {
    el.muted = true
    await el.play()
  })
  await expect.poll(() => video.evaluate((el) => el.currentTime)).toBeGreaterThan(0)
  await page.getByText('查看 HTML').click()
  await expect(page.locator('details output')).toContainText('<video')
  await expect(page.locator('details output')).toContainText('/api/files/')
  await page.getByLabel('只读').check()
  await expect(content).toHaveAttribute('contenteditable', 'false')
  await page.getByLabel('只读').uncheck()
  await page.getByTitle('撤销').click()
  await expect(video).toHaveCount(0)
  await page.getByTitle('重做').click()
  await expect(video).toHaveCount(1)
})

test('附件校验、批量添加、预览、移除、失败重试和取消', async ({ page }) => {
  await page.goto('http://127.0.0.1:4187/examples.html?demo=upload')
  const input = page.locator('.kit-upload input[type=file]')
  const file = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }
  await input.setInputFiles({ ...file, name: 'a.xyz', mimeType: 'application/octet-stream' })
  await expect(page.getByRole('alert')).toContainText('格式不支持')
  await input.setInputFiles([file, { ...file, name: 'second.txt' }])
  await expect(page.locator('.view')).toHaveCount(2)
  await page.locator('.view').first().click()
  await expect(page.getByText('下载文件')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByLabel('移除 note.txt').click()
  await expect(page.locator('.view')).toHaveCount(1)
  await page.getByLabel('上传到本机 Mock').check()
  let attempts = 0
  await page.route('http://127.0.0.1:3001/api/files', async (route) => {
    if (!attempts++) return route.abort()
    if (attempts === 2) return route.continue({ url: 'http://127.0.0.1:4185/api/files' })
    await page.waitForTimeout(500)
    await route.abort().catch(() => {})
  })
  await input.setInputFiles(file)
  await page.getByLabel('重试 note.txt').click()
  await expect(page.locator('.view')).toHaveCount(2)
  await input.setInputFiles({ ...file, name: 'cancel.txt' })
  await page.getByLabel('取消 cancel.txt').click()
  await page.unrouteAll({ behavior: 'wait' })
  await expect(page.locator('.file')).toHaveCount(2)
})

test('异步确认失败后可原地重试', async ({ page }) => {
  await page.goto('http://127.0.0.1:4187/examples.html?demo=utility')
  await page.getByLabel('模拟一次失败').check()
  await page.getByText('发布内容').click()
  await page.getByRole('dialog').getByRole('button', { name: '发布内容' }).click()
  await expect(page.getByRole('alert')).toContainText('操作失败')
  await page.getByRole('dialog').getByRole('button', { name: '重试' }).click()
  await expect(page.getByRole('status')).toContainText('已发布')
})

test('Excel 往返保留前导零，错误文件不覆盖原数据', async ({ page }) => {
  await page.goto('http://127.0.0.1:4187/examples.html?demo=excel')
  const wait = page.waitForEvent('download')
  await page.getByText('导出 Excel', { exact: true }).click()
  const download = await wait
  const input = page.locator('input[type=file]')
  await input.setInputFiles({
    name: 'bad.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('bad'),
  })
  await expect(page.getByRole('alert')).toContainText('无法解析')
  await expect(page.getByText('0001')).toBeVisible()
  await input.setInputFiles({
    name: download.suggestedFilename(),
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: await (await import('node:fs/promises')).readFile(await download.path()),
  })
  await expect(page.getByText(/已导入 2 行/)).toBeVisible()
  await expect(page.getByText('0001')).toBeVisible()
})
test('头像裁剪、联动字段、排序与团队选择', async ({ page }) => {
  const base = 'http://127.0.0.1:4187/examples.html?demo='
  await page.goto(base + 'crop')
  await page.locator('input[type=file]').setInputFiles('apps/admin/src/elephant-rest.webp')
  await page.getByLabel('缩放').fill('2')
  await page.getByText('确认裁剪').click()
  const src = await page.getByText('下载裁剪结果').getAttribute('href')
  expect(
    await page.evaluate(async (url) => {
      const img = new Image()
      img.src = url!
      await img.decode()
      return img.width
    }, src),
  ).toBe(512)
  await page.goto(base + 'conditional')
  await page.locator('.ant-select-selector').click()
  await page.getByText('邮件', { exact: true }).last().click()
  await page.getByText('预览提交数据').click()
  await expect(page.getByText('请输入接收邮箱', { exact: true })).toBeVisible()
  await page.locator('.ant-select-selector').click()
  await page.locator('.ant-select-item-option-content').getByText('站内', { exact: true }).click()
  await page.getByText('预览提交数据').click()
  await expect(page.locator('output')).toContainText('站内')
  await expect(page.locator('output')).not.toContainText('email')
  await page.goto(base + 'organize')
  await page.getByLabel('上移状态').click()
  await expect(page.locator('.kit-sort span').first()).toHaveText('状态')
  await page.goto(base + 'selection')
  await page.locator('.ant-select-selector').first().click()
  await page.getByText('设计组', { exact: true }).last().click()
  await expect(page.locator('output')).toContainText('design')
  await page.locator('.ant-select-selector').last().click()
  for (const label of ['浙江省', '杭州市', '西湖区'])
    await page.getByText(label, { exact: true }).last().click()
  await expect(page.locator('output')).toContainText('330106')
})

test('通用工作台默认无业务入口，系统分组可折叠，组件可按需隐藏', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/overview$/)
  const nav = page.locator('aside nav')
  await expect(nav).not.toContainText(/业务管理|订单管理|用户管理/)
  const toggle = nav.getByRole('button', { name: '系统管理' })
  await toggle.click()
  await expect(nav.getByTitle('菜单与权限')).toBeHidden()
  await page.getByTitle('切换侧边栏').click()
  await expect(nav.getByTitle('菜单与权限')).toBeVisible()
  await page.getByTitle('切换侧边栏').click()
  await toggle.click()
  await nav.getByTitle('菜单与权限').click()
  await expect(page.locator('main')).not.toContainText(/用户管理|订单管理/)
  await page.getByRole('switch', { name: '显示编辑与上传' }).click()
  await page.getByText('保存更改').click()
  await expect(nav.getByTitle('编辑与上传')).toHaveCount(0)
  await page.goto('/demo-media')
  await expect(page).toHaveURL(/\/overview$/)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() => page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1)
})

test('后台组件演示支持切换和重置，主题预览不会覆盖外观偏好', async ({ page }) => {
  await page.goto('/demo-basic')
  await page.getByPlaceholder('请输入姓名').fill('初始值')
  await page.getByRole('button', { name: '重置示例' }).click()
  await expect(page.getByPlaceholder('请输入姓名')).toHaveValue('')
  await page.getByRole('button', { name: '主题预览' }).click()
  await page.locator('.playground').getByRole('switch').click()
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
  await page.getByTitle('配置外观').click()
  await page.locator('.prefs').getByRole('button', { name: '18', exact: true }).click()
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--radius')))
    .toBe('18px')
  for (const old of ['users', 'orders']) {
    await page.goto('/' + old)
    await expect(page).toHaveURL(/\/overview$/)
  }
})

test('表格演示首屏容纳十行，密度偏好即时生效，窄屏不溢出', async ({ page }) => {
  await page.goto('/demo-data')
  const last = page.locator('.vxe-body--row').nth(9)
  await expect(last).toBeInViewport({ ratio: 0.99 })
  await page.getByTitle('切换表格密度').click()
  await expect.poll(() => last.evaluate((row) => row.getBoundingClientRect().height)).toBe(48)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.sheet footer')).toBeInViewport()
  await expect
    .poll(() => page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth))
    .toBe(0)
})
test('搜索直达第三层示例，侧栏不重复展开', async ({ page }) => {
  await page.goto('/overview')
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('输入页面名称或路径').fill('excel')
  await page.keyboard.press('Enter')
  await expect(page.locator('.choices [aria-pressed=true]')).toHaveText('Excel 导入导出')
  await expect(page.locator('aside nav')).not.toContainText('Excel')
  await expect(page.locator('aside nav a.router-link-active')).toHaveText('表格与数据')
})
test('小象可移动、暂停、拖放和隐藏，保存菜单触发气泡', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/access')
  const pet = page.getByRole('button', { name: '小象助手' })
  await expect(pet).toBeVisible()
  const first = (await pet.boundingBox())!
  await expect.poll(async () => (await pet.boundingBox())!.x).toBeLessThan(first.x - 6)
  await pet.focus()
  await pet.press('Enter')
  await page.getByText('暂停散步').click()
  const box = (await pet.boundingBox())!
  await page.mouse.move(box.x + 40, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(350, 450, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => Math.round((await pet.boundingBox())!.x)).toBe(310)
  await page.getByRole('switch', { name: '显示编辑与上传' }).click()
  await page.getByText('保存更改').click()
  await expect(page.locator('.companion [role=status]')).toContainText('菜单与角色权限已更新')
  await page.getByLabel('关闭消息').click()
  await pet.click()
  await page.getByText('隐藏小象').click()
  await expect(pet).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.matrix')).toBeVisible()
  await expect(pet).toHaveCount(0)
})
test('换肤同步头像、图标和小象，页面动效关闭时内页仍会散步', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    if (!localStorage.getItem('kit.prefs'))
      localStorage.setItem(
        'kit.prefs',
        JSON.stringify({ mode: 'light', primary: '#3264ed', animation: false }),
      )
  })
  await page.goto('/overview')
  const mascot = page.locator('.still-mascot')
  await expect(mascot).toHaveJSProperty('naturalWidth', 1024)
  const before = await mascot.screenshot()
  await page.getByLabel('使用主题色 5').click()
  await expect(page.locator('.brand img')).toHaveAttribute('src', /cd5c2f/)
  await expect(page.locator('.profile i')).toHaveCSS('background-image', /205, 92, 47/)
  await expect.poll(async () => before.equals(await mascot.screenshot())).toBe(false)
  await page.reload()
  await expect(page.locator('.brand img')).toHaveAttribute('src', /cd5c2f/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/demo-data')
  const pet = page.locator('.pet .walk')
  await expect(pet).toBeVisible()
  const initial = (await pet.boundingBox())!.x
  await expect
    .poll(async () => Math.abs((await pet.boundingBox())!.x - initial))
    .toBeGreaterThan(20)
})
test('助手自主动作、跟随指针、保护密码和回看网络消息', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/access')
  const pet = page.locator('.pet')
  await expect(pet.locator('.gesture')).toBeVisible({ timeout: 6000 })
  const box = (await pet.boundingBox())!
  await page.mouse.move(box.x - 62, box.y + 15)
  await expect(pet.locator('[data-action="follow"]')).toBeVisible()
  await page.evaluate(() => {
    const f = document.createElement('input')
    f.type = 'password'
    f.id = 'test-secret'
    document.body.append(f)
    f.focus()
  })
  await expect(pet.locator('[data-action="cover"]')).toBeVisible()
  await page.evaluate(() => document.getElementById('test-secret')?.remove())
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await expect(page.locator('.companion [role=status]')).toContainText('网络连接已断开')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(pet.locator('[data-action="wave"]')).toBeVisible()
  await page.getByLabel('关闭消息').click()
  await pet.press('Enter')
  await page.getByText('最近消息 · 2').click()
  await expect(page.locator('.bubble li')).toHaveText([
    '网络连接已恢复',
    '网络连接已断开，请检查网络',
  ])
})
test('登录 History 旧书签登录后保留示例参数，刷新仍能访问', async ({ page }) => {
  await page.goto('/#/demo-data?example=excel')
  await expect(page.locator('#account')).toBeVisible()
  await page.locator('#account').fill('admin')
  await page.locator('#password').fill('123456')
  await page.locator('#password').press('Enter')
  await expect(page).toHaveURL('/demo-data?example=excel')
  await page.reload()
  await expect(page).toHaveURL('/demo-data?example=excel')
  await expect(page.locator('main')).toContainText('Excel 导入导出')
})
test('桌面侧栏可折叠并恢复，切换设置和助手不丢失偏好', async ({ page }) => {
  await page.goto('http://127.0.0.1:4186')
  const nav = page.getByRole('navigation', { name: '桌面导航' })
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.getByRole('button', { name: '#7452d8' }).click()
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
  await nav.getByRole('button', { name: '小象助手' }).click()
  await page.getByRole('button', { name: '预览提醒' }).click()
  await expect(page.locator('.companion [role=status]')).toContainText('消息会在这里显示')
  await page.getByRole('button', { name: '关闭消息' }).click()
  await page.getByRole('button', { name: '关于应用' }).click()
  await expect(page.getByText('版本 0.1.0')).toBeVisible()
  await nav.getByRole('button', { name: '系统设置' }).click()
  await expect(page.getByRole('button', { name: '#7452d8' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
test('公共弹窗默认偏上，边界拖回、重开复位和搜索位置稳定', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 850 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo-data')
  const edit = page.getByText('编辑', { exact: true }).first()
  await edit.click()
  const modal = page.locator('.kit-modal:visible')
  const header = modal.locator('.ant-modal-header')
  await expect(header).toBeVisible()
  const box = async () => (await modal.boundingBox())!
  await expect(modal).toHaveCSS('transform', 'none')
  const start = await box()
  expect(start.y + start.height / 2).toBeCloseTo(374, 0)
  const drag = async (dx: number, dy: number) => {
    const b = (await header.boundingBox())!
    await page.mouse.move(b.x + 25, b.y + 20)
    await page.mouse.down()
    await page.mouse.move(b.x + 25 + dx, b.y + 20 + dy, { steps: 5 })
    await page.mouse.up()
  }
  await drag(760, 510)
  const edge = await box()
  expect(edge.x + edge.width).toBeCloseTo(1188, 0)
  expect(edge.y + edge.height).toBeCloseTo(838, 0)
  await drag(-60, -45)
  expect((await box()).x).toBeCloseTo(edge.x - 60, 0)
  expect((await box()).y).toBeCloseTo(edge.y - 45, 0)
  await modal.locator('.ant-modal-close').click()
  await expect(modal).toHaveCount(0)
  await edit.click()
  await expect.poll(async () => (await box()).y).toBeCloseTo(start.y, 0)
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await page.keyboard.press('Control+k')
  const search = page.getByPlaceholder('输入页面名称或路径')
  await expect(search).toBeVisible()
  await expect(modal).toHaveCSS('transform', 'none')
  await expect.poll(async () => (await box()).y).toBeCloseTo(153, 0)
  const top = (await box()).y
  await search.fill('/demo-data')
  await expect(modal.locator('.highlight')).toContainText('表格与数据')
  await search.fill('zzzzxxx')
  await expect(modal.getByText('清空搜索')).toBeVisible()
  expect((await box()).y).toBeCloseTo(top, 0)
  await modal.getByText('清空搜索').click()
  await expect(search).toBeFocused()
})
