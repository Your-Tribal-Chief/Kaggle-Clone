import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
// Configured for Render Static Site deployment
export default defineConfig({
  plugins: [react()],
  base: '/', // Important: keep as '/' for Render static hosting
  build: {
    outDir: 'dist',
    sourcemap: false,     // Disable sourcemaps in production for performance
    rollupOptions: {
      output: {
        // Split vendor chunks for better caching
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          motion: ['framer-motion'],
          axios: ['axios'],
        },
      },
    },
  },
  server: {
    port: 5173,
    // Proxy API calls to backend during development
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
