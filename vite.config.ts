import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

// https://vite.dev/config/
export default defineConfig({
  // Sur GitHub Pages, le site est servi sous /<nom-du-dépôt>/ : la CI fournit BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    vue(),
    ui({
      ui: {
        colors: { primary: 'moutarde', neutral: 'slate' },
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // OpenLayers dans son propre fichier : mis en cache indépendamment du code des jeux.
        manualChunks: (id) => (id.includes('node_modules/ol/') ? 'openlayers' : undefined),
      },
    },
  },
})
