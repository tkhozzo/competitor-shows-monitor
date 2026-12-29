import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/competitor-shows-monitor/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
})
