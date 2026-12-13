import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
/** 開發伺服器：只用來測元件展示頁（#/ui 只在開發模式存在） */
export const DEV_PORT = 5174

/**
 * 端到端測試：用 WebKit（Safari 的引擎）模擬 iPhone，測試正式打包後的網站。
 * 本機若無法安裝 WebKit，可設 PW_CHROMIUM_PATH 改用 Chromium 執行（只供開發時檢查）。
 */
const chromiumPath = process.env.PW_CHROMIUM_PATH

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/bookkeeping/`,
    trace: 'retain-on-failure',
  },
  projects: chromiumPath
    ? [
        {
          name: 'iphone-chromium',
          use: {
            ...devices['iPhone 15'],
            browserName: 'chromium',
            launchOptions: { executablePath: chromiumPath },
          },
        },
      ]
    : [{ name: 'iphone-webkit', use: { ...devices['iPhone 15'] } }],
  webServer: [
    {
      command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}/bookkeeping/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${DEV_PORT} --strictPort`,
      url: `http://localhost:${DEV_PORT}/bookkeeping/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
