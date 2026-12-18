import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/saqly/',
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    allowedHosts: ['.manus.computer'],
  },
})
