import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Pure logic and the Apps Script code against fake Google services: no DOM needed.
    environment: 'node',
    include: ['tests/**/*.test.js']
  }
})
