/**
 * 由 scripts/icon.svg 產生 public/ 內所有 App 圖示。
 * 用法：npm run icons（需要 Playwright 的 Chromium；本機無法下載時設 PW_CHROMIUM_PATH）
 */
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const root = new URL('..', import.meta.url)
const svg = await readFile(new URL('scripts/icon.svg', root), 'utf8')

// maskable：Android 會裁成圓形，主體縮到中央 80% 安全區
const maskable = svg.replace(
  '<g id="mark" transform="translate(-36 0)">',
  '<g id="mark" transform="translate(512 512) scale(0.78) translate(-476 -540)">',
)
// favicon：圓角方形、透明背景
const rounded = svg.replace(
  '<rect id="background" width="1024" height="1024"',
  '<rect id="background" width="1024" height="1024" rx="230"',
)

const outputs = [
  ['pwa-192x192.png', svg, 192, false],
  ['pwa-512x512.png', svg, 512, false],
  ['maskable-icon-512x512.png', maskable, 512, false],
  // iOS 會自己裁圓角，apple-touch-icon 不可透明
  ['apple-touch-icon.png', svg, 180, false],
]

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
})
const page = await browser.newPage()
for (const [name, source, size, transparent] of outputs) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`,
  )
  const png = await page.screenshot({ omitBackground: transparent })
  await writeFile(new URL(`public/${name}`, root), png)
  console.log(`public/${name}`)
}
await browser.close()

const favicon = rounded
  .replace(/<!--[\s\S]*?-->\n\s*/, '')
  .replace(/filter="url\(#shadow\)"\s*/g, '')
await writeFile(new URL('public/favicon.svg', root), favicon)
console.log('public/favicon.svg')
