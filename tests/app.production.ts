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
  await page.addInitScript(() => {
    if (['5173', '4183'].includes(location.port) && !localStorage.getItem('kit.demo.access.v1'))
      localStorage.setItem(
        'kit.demo.access.v1',
        JSON.stringify([
          { key: 'users', visible: true },
          { key: 'orders', visible: true },
        ]),
      )
  })
  await page.goto('/#/users')
  await expect(page.getByText('共 128 条记录')).toBeVisible()
  await expect(page.getByText('陈思远', { exact: true }).first()).toBeVisible()
  expect(
    urls.some((path) =>
      /\/(Overview|Settings|ListEditor|scene|three-core|three-webgl)-/.test(path),
    ),
  ).toBe(false)
  await page.getByTitle('订单管理').click()
  await expect(page.getByText('共 86 条记录')).toBeVisible()
  await page.getByText('新增订单', { exact: true }).click()
  await expect(page.getByPlaceholder('请输入订单编号')).toBeVisible()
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
  await page.goto('/#/overview')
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
  await expect(page.getByText('系统设置')).toBeVisible()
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

test('登录小猫会捂眼、偷看、接受摸头，错误密码留在登录页', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /shader|webgl/i.test(msg.text())) failures.push(msg.text())
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#/login')
  const cat = page.getByRole('button', { name: '摸摸小猫' })
  const password = page.getByLabel('演示密码', { exact: true })
  const pose = (name: string) => expect(cat).toHaveAttribute('data-pose', name)
  await expect(cat).toBeEnabled({ timeout: 15000 })
  await pose('idle')
  await expect(cat).toHaveAttribute('data-renderer', 'webgl')
  expect(
    await cat.locator('canvas').evaluate((el) => el.width / el.clientWidth),
  ).toBeGreaterThanOrEqual(1.99)
  const first = await cat.screenshot()
  await expect.poll(async () => first.equals(await cat.screenshot())).toBe(false)
  await cat.locator('canvas').dispatchEvent('webglcontextlost')
  await expect(cat).toHaveAttribute('data-renderer', 'frames')
  await cat.click()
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
  await expect(page.getByText('演示密码为 123456，请重新输入')).toBeVisible()
  await expect(page).toHaveURL(/#\/login$/)
  await page.getByText('填入示例密码').click()
  await cat.press('Enter')
  await pose('happy')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(cat).toHaveAttribute('data-renderer', 'paused')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
  expect(failures).toEqual([])
})
test('登录页窄屏触控可选择只读访客并提交演示密码', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto('http://127.0.0.1:4183/#/login')
    const cat = page.getByRole('button', { name: '摸摸小猫' })
    await cat.tap()
    await expect(cat).toHaveAttribute('data-pose', 'happy')
    await page.getByRole('button', { name: '只读访客' }).tap()
    await page.getByLabel('演示密码', { exact: true }).fill('123456')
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
  await page.goto('/#/overview', { waitUntil: 'networkidle' })
  await expect(page.locator('.visual')).toHaveAttribute('data-renderer', 'paused')
  await expect(page.locator('.still-cat')).toHaveJSProperty('naturalWidth', 1024)
  await expect(page.getByText('播放小猫动画')).toHaveCount(0)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '快捷入口' })).toBeVisible()
  await expect(page.locator('.visual')).toHaveAttribute('data-renderer', 'paused')
})

test('登录页没有 WebGL 时小猫自动播放连续动作', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, canvas, args) {
        return args[0] === 'webgl2' ? null : Reflect.apply(target, canvas, args)
      },
    })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#/login')
  const cat = page.locator('.visual')
  await expect(cat).toHaveAttribute('data-renderer', 'frames')
  const frames = cat.locator('.frames')
  const first = await frames.screenshot()
  await expect.poll(async () => first.equals(await frames.screenshot())).toBe(false)
  await page.getByLabel('演示密码', { exact: true }).fill('123')
  await expect(cat).toHaveAttribute('data-pose', 'hide')
  await expect(frames).toHaveCSS('background-position', '100% 100%')
  await expect(cat).toHaveAttribute('data-pose', 'peek')
  await cat.click()
  await expect(cat).toHaveAttribute('data-pose', 'happy')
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
  await page.locator('input[type=file]').setInputFiles('apps/admin/src/cat-rest.webp')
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
