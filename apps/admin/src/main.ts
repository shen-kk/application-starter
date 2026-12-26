import { catalog } from './catalog'
import { tablePolicy } from '@kit/pro'
import { plugins } from './plugins'
import { setIdentity, profiles, identity, permitted, landing, allowed } from './access'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import { pages } from './pages'
import './style.css'
const routes = [
  { path: '/login', component: () => import('./Login.vue') },
  { path: '/access', component: () => import('./Access.vue') },
  { path: '/overview', component: () => import('./Overview.vue') },
  ...catalog.map(({ key }) => ({ path: '/' + key, component: () => import('./Showcase.vue') })),
  ...pages.map((schema) => ({
    path: '/' + schema.key,
    component: () => import('@kit/pro/ListPage'),
    props: { schema },
  })),
  { path: '/:pathMatch(.*)*', redirect: landing },
]
// Preserve bookmarks created before history routing.
if (location.pathname === '/' && /^#\/[\w-]+(?:\?|$)/.test(location.hash)) {
  window.history.replaceState(window.history.state, '', location.hash.slice(1))
}
// Static hosting needs a real entry file for each history route.
const relative = location.pathname.slice(import.meta.env.BASE_URL.length)
if (/^[a-z0-9-]+\/$/.test(relative))
  history.replaceState(
    history.state,
    '',
    location.pathname.slice(0, -1) + location.search + location.hash,
  )
if (import.meta.env.VITE_KIVO_PREVIEW === 'true' && location.search === '?preview=1') {
  setIdentity(profiles[0])
  history.replaceState(history.state, '', location.pathname)
}
const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })
router.beforeEach((to) => {
  if (to.path === '/login') return identity.value ? landing() : true
  if (!identity.value) return { path: '/login', query: { redirect: to.fullPath } }
  if (!permitted(to.path)) return '/overview'
  return true
})
const app = createApp(App).provide(tablePolicy, { plugins, allowed }).use(createPinia()).use(router)
app.mount('#app')
