const $ = (s) => document.querySelector(s)
function choices(id, items, initial) {
  for (const [key, text] of Object.entries(items)) {
    const label = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'checkbox'
    input.value = key
    input.checked = initial.includes(key)
    label.append(input, text)
    $(id).append(label)
  }
}
choices(
  '#apps',
  {
    admin: '管理后台',
    website: '官网',
    desktop: '桌面应用',
    mobile: '移动应用',
    mock: 'Mock 服务',
    docs: '文档',
  },
  ['admin', 'docs'],
)
const plugins = {
  examples: '组件演示',
  editor: '富文本',
  upload: '上传',
  excel: 'Excel',
  exportCsv: 'CSV 导出',
  assistant: 'Kiki 助手',
}
choices('#plugins', plugins, Object.keys(plugins))
const values = (s) => [...document.querySelectorAll(s)].map((x) => x.value)
let busy = false
function update() {
  const apps = values('#apps :checked')
  for (const el of document.querySelectorAll('#plugins input')) {
    el.disabled =
      el.value === 'assistant'
        ? !apps.includes('admin') && !apps.includes('desktop')
        : !apps.includes('admin') ||
          (['editor', 'upload', 'excel'].includes(el.value) && !$('#plugins input').checked)
  }
  $('#hex').textContent = $('#primary').value
  $('pre').textContent = apps.length
    ? 'cd ' +
      $('#dir').value +
      '\npnpm install\n' +
      (apps.some((x) => x !== 'mobile') ? 'pnpm dev\n' : '') +
      (apps.includes('mobile') ? '用 HBuilderX 打开 apps/mobile' : '')
    : '请至少选择一个平台'
  $('button').disabled = busy || !apps.length
}
$('form').oninput = update
update()
$('form').onsubmit = (e) => {
  e.preventDefault()
  const dir = $('#dir').value
  if (busy || !values('#apps :checked').length) return
  busy = true
  update()
  $('output').textContent = '正在生成项目…'
  const worker = new Worker('./worker.mjs', { type: 'module' })
  const done = (message) => {
    busy = false
    worker.terminate()
    update()
    $('output').textContent = message
  }
  worker.onerror = () => done('加载失败，请刷新后重试')
  worker.onmessage = ({ data }) => {
    if (data.error) return done(data.error)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([data.bytes], { type: 'application/zip' }))
    a.download = dir + '.zip'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    done('已生成 ' + dir + '.zip')
  }
  worker.postMessage({
    dir,
    name: $('#name').value.trim(),
    primary: $('#primary').value,
    apps: values('#apps :checked'),
    disable: values('#plugins input:not(:checked)'),
  })
}
