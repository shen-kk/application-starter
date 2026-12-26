import { defineConfig } from 'vitepress'
import brand from '../../../project.config.json'
const components = [
  ['基础控件', 'controls'],
  ['ImageCrop 图片裁剪', 'crop'],
  ['Excel 导入与导出', 'excel'],
  ['树形选择与地区级联', 'selection'],
  ['穿梭框与拖拽排序', 'organize'],
  ['动态表单', 'conditional'],

  ['RichEditor 富文本', 'editor'],
  ['上传与文件预览', 'upload'],
  ['复制与异步确认', 'utility'],
  ['Modal 弹窗', 'modal'],
  ['DeleteDialog 删除确认', 'delete'],
  ['SchemaForm 表单', 'form'],
  ['ListSearch 搜索', 'search'],
  ['ListPage 表格', 'table'],
  ['表格操作与权限', 'actions'],
  ['AppProvider 主题', 'theme'],
  ['MobileSettings 系统设置', 'mobile'],
].map(([text, key]) => ({ text, link: '/components/' + key }))
export default defineConfig({
  base: process.env.KIVO_DOCS_BASE || '/',
  ignoreDeadLinks: [/^http:[/][/]localhost:[0-9]+/],
  lang: 'zh-CN',
  title: brand.name === '应用模板' ? '开发手册' : brand.name + ' 开发手册',
  description: '多端项目搭建、组件示例和接口说明',
  vite: {
    resolve: { dedupe: ['vue'] },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('/node_modules/@vxe-ui/core/') ||
              id.includes('/node_modules/xe-utils/')
            )
              return 'grid-core'
            if (id.includes('/node_modules/vxe-table/es/')) return 'grid-engine'
          },
        },
      },
    },
  },
  themeConfig: {
    nav: [
      { text: '指南', link: '/' },
      { text: '组件', link: '/components/' },
      { text: '数据接入', link: '/source' },
      { text: '平台', link: '/platforms' },
    ],
    sidebar: [
      {
        text: '开始使用',
        items: [
          { text: '快速开始', link: '/' },
          { text: '脚手架、扩展与 AI', link: '/toolkit' },
          { text: '管理后台与权限', link: '/admin' },
          { text: '生成项目与列表', link: '/lists' },
          { text: '数据源与 Mock', link: '/source' },
          { text: '平台与发布', link: '/platforms' },
        ],
      },
      { text: '组件', items: [{ text: '组件总览', link: '/components/' }, ...components] },
    ],
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '没有找到相关内容',
                resetButtonTitle: '清空',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
    outline: { label: '本页目录' },
    sidebarMenuLabel: '目录',
    returnToTopLabel: '回到顶部',
    docFooter: { prev: '上一页', next: '下一页' },
  },
})
