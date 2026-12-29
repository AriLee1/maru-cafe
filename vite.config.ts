import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// GitHub Pages serves this repo at https://arilee1.github.io/maru-cafe/
// If you later move to a custom domain (e.g. marucafe.com), change base to '/'.
export default defineConfig({
  base: '/maru-cafe/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        cafe: resolve(__dirname, 'index.html'),
        play: resolve(__dirname, 'play/index.html'),
        // the only page that loads three / @react-three/*
        bagel: resolve(__dirname, 'play/bagel/index.html'),
      },
    },
  },
})
