import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4179'

export default defineConfig({
  use: { baseURL },
  webServer: {
    command: 'pnpm --dir ../.. dev:career-game --host 127.0.0.1 --port 4179 --strictPort',
    url: baseURL,
  },
})
