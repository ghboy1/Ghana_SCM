import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/Ghana_SCM/',
  optimizeDeps: {
    exclude: ['jspdf', 'jspdf-autotable'],
  },
})
