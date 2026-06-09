import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/mc-hosting/', // change to your GitHub repo name
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
