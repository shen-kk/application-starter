import { tablePolicy } from '@kit/pro'
import { plugins } from './plugins'
import { identity, permitted, landing, allowed } from './access'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import { pages } from './pages'
import './style.css'
const routes = [
  { path: '/login', component: () => import('./Login.vue') },
  { path: '/access', component: () => import('./Access.vue') },
  { path: '/overview', component: () => import('./Overview.vue') },
  ...pages.map((schema) => ({
    path: '/' + schema.key,
    component: () => import('@kit/pro/ListPage'),
    props: { schema },
  })),
  { path: '/:pathMatch(.*)*', redirect: landing },
]
const router = createRouter({ history: createWebHashHistory(), routes })
router.beforeEach((to) => {
  if (to.path === '/login') return identity.value ? landing() : true
  if (!identity.value) return { path: '/login', query: { redirect: to.path } }
  if (!permitted(to.path)) return '/overview'
  return true
})
const app = createApp(App).provide(tablePolicy, { plugins, allowed }).use(createPinia()).use(router)
app.mount('#app')
