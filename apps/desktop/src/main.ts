import { createApp } from 'vue'
import { isTauri } from '@tauri-apps/api/core'
import App from './App.vue'
import './style.css'
if (isTauri() && location.search === '?companion=1') {
  document.documentElement.classList.add('pet-window')
  import('./DesktopPet.vue').then(({ default: Pet }) => createApp(Pet).mount('#app'))
} else createApp(App).mount('#app')
