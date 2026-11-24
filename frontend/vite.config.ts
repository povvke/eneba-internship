import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Forward /api/* to the Go backend during development.
      // Set API_PORT if the backend runs on a different PORT.
      '/api': `http://localhost:${process.env.API_PORT ?? '8081'}`,
    },
  },
})
