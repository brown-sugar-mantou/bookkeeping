import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { initDatabase } from './data'
import './index.css'

// 首次開啟時建立「現金」帳戶與內建分類；畫面的查詢會等資料庫開啟後才執行
void initDatabase()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
