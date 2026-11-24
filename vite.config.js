import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // three.js is large and rarely changes – keep it in its own cacheable file
        manualChunks: { three: ['three'] },
      },
    },
  },
})
