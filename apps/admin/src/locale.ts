import { ref, watch } from 'vue'
const labels: Record<string, string> = {
  工作台: 'Workspace',
  导航布局: 'Navigation',
  侧边: 'Side',
  顶部: 'Top',
  菜单与权限: 'Access',
  组件演示: 'Examples',
  系统管理: 'System',
  应用页面: 'Pages',
  偏好设置: 'Preferences',
  开发文档: 'Docs',
  搜索页面: 'Search',
  退出登录: 'Sign out',
  切换主题: 'Theme',
  切换全屏: 'Full screen',
  配置外观: 'Appearance',
  登录工作空间: 'Sign in',
  账号: 'Account',
  密码: 'Password',
  请输入账号: 'Enter account',
  请输入密码: 'Enter password',
  登录: 'Sign in',
  隐藏密码: 'Hide password',
  显示密码: 'Show password',
  请输入账号和密码: 'Enter your account and password',
  '账号或密码错误，请重新输入': 'Incorrect account or password',
  快捷入口: 'Shortcuts',
  配置导航和角色授权: 'Menus and roles',
  '主题、布局与显示方式': 'Theme and layout',
  按名称或路径查找: 'Find by name or path',
  组件用法和开发指南: 'Guides and components',
  工作台外观: 'Workspace appearance',
  更多设置: 'More settings',
  外观模式: 'Mode',
  主题色: 'Accent',
  浅色: 'Light',
  深色: 'Dark',
  跟随系统: 'System',
  基础与反馈: 'Controls',
  表单与选择: 'Forms',
  编辑与上传: 'Media',
  表格与数据: 'Tables',
}
const key = 'kivo.language'
export const english = ref(false)
try {
  english.value = localStorage.getItem(key) === 'en'
} catch {}
watch(
  english,
  (value) => {
    document.documentElement.lang = value ? 'en' : 'zh-CN'
  },
  { immediate: true },
)
export function switchLanguage() {
  english.value = !english.value
  try {
    localStorage.setItem(key, english.value ? 'en' : 'zh-CN')
  } catch {}
}
export const t = (text: string) => (english.value ? (labels[text] ?? text) : text)
