import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwind()],
  clearScreen: false,
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Keep the grid's initialization dependencies outside the lazy page module.
          includeDependenciesRecursively: false,
          groups: [
            // Cache Three.js independently from the character model and interaction logic.
            { name: 'three-core', test: /[/\\]three[/\\]build[/\\]three\.core\.js$/ },
            { name: 'three-webgl', test: /[/\\]three[/\\]build[/\\]three\.module\.js$/ },
            { name: 'grid-core', test: /node_modules[/\\](?:xe-utils|@vxe-ui[/\\]core)[/\\]/ },
            { name: 'grid', test: /node_modules[/\\]vxe-table[/\\]es[/\\]/ },
          ],
        },
      },
    },
  },
})
