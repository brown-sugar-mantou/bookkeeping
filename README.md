# 記帳

個人記帳 PWA。資料只存在手機本機（IndexedDB），部署在 GitHub Pages，iPhone 用 Safari「加入主畫面」後像一般 app 一樣全螢幕、離線使用。

網址：https://brown-sugar-mantou.github.io/bookkeeping/

## 在 iPhone 上安裝

1. 用 Safari 打開上面的網址。
2. 點底部的「分享」按鈕。
3. 往下捲，點「加入主畫面」，確認名稱後點「加入」。
4. 之後一律從主畫面的圖示開啟；第一次開啟後，飛航模式也能使用。

主畫面 app 與 Safari 分頁的資料是分開的；刪除主畫面圖示會一併刪除資料，請先備份。

## 開發

需要 Node.js 22（見 `.nvmrc`）。

```sh
npm install
npm run dev          # 開發伺服器：http://localhost:5173/bookkeeping/
npm run build        # 型別檢查 + 打包到 dist/
npm run preview      # 預覽打包結果（Service Worker 只在這裡啟用）
```

設計系統元件展示頁（只在開發模式）：http://localhost:5173/bookkeeping/#/ui

### 檢查與測試

```sh
npm run typecheck    # TypeScript（strict）
npm run lint         # ESLint
npm run format       # Prettier 自動排版（CI 用 format:check）
npm test             # Vitest 單元測試
npm run test:e2e     # Playwright：WebKit 模擬 iPhone，測打包後的網站
```

第一次跑端到端測試前先安裝 WebKit：`npx playwright install --with-deps webkit`。

### 技術

Vite、React、TypeScript（strict）、Tailwind CSS、React Router（hash 路由）、vite-plugin-pwa（manifest、Service Worker、「有新版本」提示）、Vitest、Playwright。

### 資料夾

| 路徑            | 內容                                                          |
| --------------- | ------------------------------------------------------------- |
| `src/app/`      | 路由、底部分頁列、更新提示、安裝教學                          |
| `src/data/`     | 資料層（Dexie、型別、統計）                                   |
| `src/ui/`       | 設計系統共用元件                                              |
| `src/features/` | 各功能頁面，只依賴 `data/` 與 `ui/`                           |
| `e2e/`          | Playwright 端到端測試                                         |
| `public/`       | App 圖示（原稿 `scripts/icon.svg`，`npm run icons` 重新產生） |

### 部署

- 每個 PR 與 main 都會跑 `.github/workflows/ci.yml`：型別檢查、ESLint、Prettier、Vitest、Playwright。
- 合併到 main 後，`.github/workflows/deploy.yml` 打包並發佈到 GitHub Pages，約 2 分鐘上線；已安裝的 app 下次開啟時會顯示「有新版本，點此更新」。
- 一次性設定：repo 的 **Settings → Pages → Build and deployment → Source** 選「GitHub Actions」。
