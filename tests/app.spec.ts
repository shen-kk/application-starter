import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith('通用工作台')) return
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
  if (info.title.startsWith('登录')) return
  await page.addInitScript(() => {
    if (['5173', '4183'].includes(location.port) && !sessionStorage.getItem('kit.demo.identity'))
      sessionStorage.setItem('kit.demo.identity', 'admin')
  })
})
for (const [key, title, label] of [
  ['users', '用户', '用户信息'],
  ['orders', '订单', '订单编号'],
]) {
  test(title + '的列表遵循统一交互', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/#/' + key)
    await expect(page.getByRole('heading', { name: title + '管理' })).toBeVisible()
    const total = key === 'users' ? 128 : 86
    const count = (n: number) => page.getByText('共 ' + n + ' 条记录')
    const query = page.getByPlaceholder('搜索' + title + '信息')
    await expect(count(total)).toBeVisible()
    await page.locator('.ant-pagination-item-2').click()
    if (key === 'orders') {
      const row = page.locator('.composite').first()
      await expect(row.locator('img')).toHaveJSProperty('naturalWidth', 96)
      await expect(row.locator('small')).toContainText('MO')
      await expect(row.locator('b')).not.toBeEmpty()
      await expect(page.locator('.vxe-table--header').first()).not.toContainText('产品')
    }
    await page.getByTitle('刷新', { exact: true }).click()
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('2')
    await query.fill('没有这样的记录')
    await page.getByRole('button', { name: /查\s*询/ }).click()
    await expect(count(0)).toBeVisible()
    await page.getByRole('button', { name: /重\s*置/ }).click()
    await expect(count(total)).toBeVisible()
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('1')
    await page.getByText('新增' + title, { exact: true }).click()
    const modal = page.getByRole('dialog')
    await modal.getByPlaceholder('请输入' + label).fill('测试记录')
    if (key === 'users') await modal.getByPlaceholder('请输入电子邮箱').fill('test@example.com')
    else {
      await modal.getByPlaceholder('请输入客户').fill('测试客户')
      await modal.getByPlaceholder('请输入产品').fill('测试商品')
      await modal.getByPlaceholder('请输入金额').fill('29.9')
    }
    await modal.getByRole('button', { name: /保\s*存/ }).click()
    await expect(count(total + 1)).toBeVisible()
    await page
      .getByText('编辑', { exact: true })
      .filter({ visible: true })
      .and(page.getByRole('button'))
      .first()
      .click()
    await modal.getByPlaceholder('请输入' + label).fill('已修改')
    await modal.getByRole('button', { name: /保\s*存/ }).click()
    await expect(page.getByText('已修改').first()).toBeVisible()
    await page.getByRole('button', { name: '删除', exact: true }).first().click()
    await page.getByText('确认删除', { exact: true }).click()
    await expect(count(total)).toBeVisible()
    await page.getByTitle('切换主题').click()
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
    await expect(count(total)).toBeVisible()
    expect(errors).toEqual([])
  })
}
test('窄屏导航和列设置', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/users')
  await page.getByTitle('打开菜单').click()
  await page.getByTitle('订单管理').click()
  await expect(page.getByText('共 86 条记录')).toBeVisible()
  await page.getByTitle('列设置').click()
  await page.locator('.ant-popover').getByText('金额').click()
  await expect(page.locator('.vxe-header--column').getByText('金额')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('桌面只有系统设置，主题和偏好保存后可恢复', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 450 })
  await page.goto('http://localhost:1420')
  await expect(page.getByRole('heading', { name: '系统设置' })).toBeVisible()
  await page.getByRole('button', { name: '深色', exact: true }).click()
  await page.getByRole('button', { name: '#7452d8' }).click()
  await page.getByRole('switch', { name: '紧凑布局' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
  await expect(page.locator('main')).toHaveClass(/compact/)
  await expect(page.getByRole('button', { name: '#7452d8' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByText('恢复默认', { exact: true }).click()
  await page.getByText('确认恢复').click()
  await page.reload()
  await expect(page.getByRole('button', { name: '跟随系统' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('main')).not.toHaveClass(/compact/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(680)
})
test('Mock 契约支持增查删', async ({ request }) => {
  const url = 'http://localhost:3001/api/users'
  const id = crypto.randomUUID()
  const r = await request.post(url, { data: { id, name: id, status: '正常' } })
  expect(r.ok()).toBeTruthy()
  const page = await (await request.get(url + '?q=' + id)).json()
  expect(page.total).toBe(1)
  expect((await request.delete(url + '/' + id)).ok()).toBeTruthy()
  expect((await request.get(url + '?size=0')).status()).toBe(400)
})
test('角色切换统一控制增删改和插件', async ({ page }) => {
  await page.goto('/#/users')
  const download = page.waitForEvent('download')
  await page.getByTitle('导出当前页').click()
  expect((await download).suggestedFilename()).toContain('第1页')
  await page.locator('.identity').click()
  await page.locator('.role-option').filter({ hasText: '普通成员' }).click()
  await expect(page.getByText('新增用户')).toHaveCount(0)
  await expect(page.getByTitle('导出当前页')).toHaveCount(0)
  await page.getByTitle('订单管理').click()
  await expect(page.getByText('新增订单')).toBeVisible()
  await expect(page.getByTitle('导出当前页')).toBeVisible()
  await expect(page.locator('.remove')).toHaveCount(0)
  await expect(page.locator('.edit').first()).toBeVisible()
})
test('主题和密度跨页面生效', async ({ page }) => {
  await page.goto('/#/users')
  await page.getByTitle('切换表格密度').click()
  await page.getByTitle('配置外观').click()
  await page.getByRole('button', { name: '#7452d8' }).click()
  await page.keyboard.press('Escape')
  await page.getByTitle('订单管理').click()
  await expect(page.getByText('共 86 条记录')).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('.vxe-body--row')
        .first()
        .evaluate((el) => el.getBoundingClientRect().height),
    )
    .toBe(48)
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--primary')))
    .toBe('#7452d8')
})
for (const [key, first, second] of [
  ['users', '正常', '未激活'],
  ['orders', '已完成', '处理中'],
]) {
  test(key + ' 读取失败可重试，状态页签与查询联动，删除末页唯一条目自动回退', async ({ page }) => {
    const cache = 'kit.demo.' + key
    await page.addInitScript((cache) => localStorage.setItem(cache, '{'), cache)
    await page.goto('/#/' + key)
    await expect(page.locator('.failure')).toContainText('数据加载失败')
    await page.evaluate(
      ({ cache, first, second }) => {
        const rows = Array.from({ length: 11 }, (_, i) => ({
          id: String(i),
          name: '测试记录' + i,
          status: i === 10 ? second : first,
        }))
        localStorage.setItem(cache, JSON.stringify(rows))
      },
      { cache, first, second },
    )
    await page.locator('.failure button').click()
    const total = page.locator('.sheet footer > span')
    await expect(total).toHaveText('共 11 条记录')
    const card = page.locator('.metrics button').filter({ hasText: second })
    await card.click()
    await expect(card).toHaveAttribute('aria-pressed', 'true')
    await expect(total).toHaveText('共 1 条记录')
    await expect(page.locator('.filterbar .ant-select-selection-item')).toHaveText(second)
    await page.locator('.metrics button').first().click()
    await page.locator('.ant-pagination-item-2').click()
    await expect(page.getByText('测试记录10', { exact: true }).first()).toBeVisible()
    await page.getByRole('button', { name: '删除', exact: true }).first().click()
    await page.getByText('确认删除', { exact: true }).click()
    await expect(total).toHaveText('共 10 条记录')
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('1')
    await expect(page.getByText('测试记录0', { exact: true }).first()).toBeVisible()
    await expect(card.locator('strong')).toHaveText('0')
  })
}

test('列表删除确认共用危险按钮，操作并排且可取消', async ({ page }) => {
  await page.goto('/#/users')
  await page.getByRole('button', { name: '删除', exact: true }).first().click()
  const modal = page.getByRole('dialog')
  const cancel = modal.getByRole('button', { name: '取消' })
  const remove = modal.getByRole('button', { name: '确认删除' })
  await expect(remove).toHaveClass(/dangerous/)
  await expect
    .poll(
      async () =>
        await cancel.evaluate(
          (b) => b.offsetTop === (b.nextElementSibling as HTMLElement)?.offsetTop,
        ),
    )
    .toBe(true)
  await cancel.click()
  await expect(modal).toHaveCount(0)
  await expect(page.getByText('共 128 条记录')).toBeVisible()
})

for (const [key, entity, field] of [
  ['users', '用户', '用户信息'],
  ['orders', '订单', '订单编号'],
]) {
  test(entity + '编辑校验紧随字段、聚焦首错并独立清除', async ({ page }) => {
    await page.goto('/#/' + key)
    await page.getByText('新增' + entity, { exact: true }).click()
    const modal = page.getByRole('dialog')
    await modal.getByRole('button', { name: '保存' }).click()
    const first = modal.getByPlaceholder('请输入' + field)
    await expect(first).toBeFocused()
    await expect(first).toHaveAccessibleDescription('请输入' + field)
    const other = modal.getByPlaceholder(key === 'users' ? '请输入电子邮箱' : '请输入金额')
    await other.fill('wrong')
    await expect(other).toHaveAccessibleDescription(
      key === 'users' ? '请输入有效的邮箱地址' : '请输入非负金额，最多两位小数',
    )
    await first.fill('示例')
    await expect(first).toHaveAttribute('aria-invalid', 'false')
    await expect(other).toHaveAttribute('aria-invalid', 'true')
    await page.keyboard.press('Escape')
    await expect(modal).toHaveCount(0)
  })
  test(entity + '列表仅滚动数据行，少量与空数据保持满高', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 780 })
    await page.goto('/#/' + key)
    const scroll = page.locator('.vxe-table--body-inner-wrapper').first()
    const footer = page.locator('.sheet footer')
    const positions = () =>
      page.evaluate(() =>
        ['header', '.filterbar', '.vxe-table--header-wrapper', '.sheet footer'].map((x) =>
          Math.round(document.querySelector(x)!.getBoundingClientRect().top),
        ),
      )
    await expect(scroll).toBeVisible()
    await expect
      .poll(() =>
        footer.evaluate((el) => Math.round(window.innerHeight - el.getBoundingClientRect().bottom)),
      )
      .toBe(17)
    const before = await positions()
    await scroll.hover()
    await page.mouse.wheel(0, 400)
    await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    expect(await positions()).toEqual(before)
    const input = page.getByPlaceholder('搜索' + entity + '信息')
    for (const [q, n] of [
      ['10001', 1],
      ['无匹配内容', 0],
    ] as const) {
      await input.fill(q)
      await input.press('Enter')
      await expect(footer).toContainText('共 ' + n + ' 条记录')
      expect(await positions()).toEqual(before)
    }
    await page.getByTitle('全屏表格').click()
    await expect
      .poll(() =>
        footer.evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom)),
      )
      .toBe(13)
    await page.keyboard.press('Escape')
    await expect(page.getByTitle('全屏表格')).toBeVisible()
    await page.evaluate(() =>
      localStorage.setItem(
        'kit.prefs',
        JSON.stringify({ mode: 'dark', primary: '#7452d8', layout: 'top', tabs: false }),
      ),
    )
    await page.reload()
    await expect(page.locator('.tabs')).toHaveCount(0)
    await expect(page.locator('.topnav')).toBeVisible()
    await expect
      .poll(() =>
        footer.evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom)),
      )
      .toBe(17)
  })
}
test('展开查询，收起仍保留条件，重置清空条件', async ({ page, request }) => {
  await page.goto('/#/orders')
  await page.getByRole('button', { name: '展开', exact: true }).click()
  const customer = page.getByPlaceholder('请输入客户')
  await customer.fill('陈思远')
  await page.getByRole('button', { name: '查询', exact: true }).click()
  await expect(page.locator('.sheet footer')).toContainText('共 5 条记录')
  await page.getByRole('button', { name: '收起', exact: true }).click()
  await expect(page.getByRole('button', { name: '展开 (1)' })).toBeVisible()
  await page.getByTitle('隐藏搜索').click()
  await page.getByTitle('显示搜索').click()
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect(page.locator('.sheet footer')).toContainText('共 86 条记录')
  const result = await request.get('http://localhost:3001/api/orders', {
    params: { 'filter[customer]': '陈思远' },
  })
  expect((await result.json()).total).toBe(5)
})

test('登录回到目标页面，角色授权同时限制菜单、路由和工作台', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#/orders')
  await expect(page.getByRole('heading', { name: '登录工作空间' })).toBeVisible()
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByText('共 86 条记录')).toBeVisible()
  await page.getByTitle('菜单与权限').click()
  await page.locator('.options').filter({ hasText: '用户管理' }).getByText('查看').click()
  await page.getByText('保存更改').click()
  await expect(page.getByText('菜单与角色权限已更新')).toBeVisible()
  await page.locator('.identity').click()
  await page.locator('.role-option').filter({ hasText: '普通成员' }).click()
  await expect(page.locator('.actions').getByText('订单管理')).toBeVisible()
  await expect(page.getByTitle('用户管理')).toHaveCount(0)
  await page.goto('/#/users')
  await expect(page).toHaveURL(/#\/overview$/)
  await page.reload()
  await expect(page.locator('.actions').getByText('订单管理')).toBeVisible()
  await expect(page.locator('.actions').getByText('用户管理')).toHaveCount(0)
  await expect(page.getByTitle('菜单与权限')).toHaveCount(0)
  await page.locator('.identity').click()
  await page.getByText('退出登录').click()
  await expect(page.getByRole('heading', { name: '登录工作空间' })).toBeVisible()
})

for (const [key, entity, other, field, before] of [
  ['users', '用户', '订单', '所属部门', '角色'],
  ['orders', '订单', '用户', '金额', '客户'],
]) {
  test(entity + '详情、调整列顺序、选中导出与标签状态', async ({ page }) => {
    await page.goto('/#/' + key)
    await page
      .getByTitle('查看' + entity + '详情')
      .first()
      .click()
    await page.getByTitle('下一条').click()
    await expect(page.locator('.detail-nav')).toContainText('2 / 10')
    await page.keyboard.press('Escape')
    await page.getByTitle('列设置').click()
    await page.getByTitle('上移' + field).click()
    await page.getByTitle('列设置').click()
    const header = page.locator('.vxe-table--header').first()
    await expect(header).toHaveText(new RegExp(field + '.*' + before))
    await page.locator('.vxe-body--row input[type=checkbox]').first().click()
    const download = page.waitForEvent('download')
    await page.getByTitle('导出选中').click()
    expect((await download).suggestedFilename()).toContain('选中1条')
    await page.locator('.ant-pagination-item-2').click()
    await expect(page.getByTitle('导出当前页')).toBeVisible()
    const q = page.getByPlaceholder('搜索' + entity + '信息')
    await q.fill('未提交的条件')
    await page.getByTitle(other + '管理').click()
    await expect(page.getByRole('heading', { name: other + '管理' })).toBeVisible()
    await page.getByTitle(entity + '管理').click()
    await expect(q).toHaveValue('未提交的条件')
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('2')
    await page.getByLabel('关闭' + entity + '管理').click()
    await expect(q).toHaveCount(0)
    await page.getByTitle(entity + '管理').click()
    await expect(q).toHaveValue('')
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('1')
    await expect(header).toHaveText(new RegExp(field + '.*' + before))
  })
}

test('通用工作台默认无业务入口，系统分组可折叠，示例按需启用', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page).toHaveURL(/#\/overview$/)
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
  await page.locator('.menu-line').filter({ hasText: '/users' }).getByRole('switch').click()
  await page.getByText('保存更改').click()
  await expect(nav.getByTitle('用户管理')).toBeVisible()
  await expect(nav.getByTitle('订单管理')).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() => page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1)
})
