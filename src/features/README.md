# src/features

各功能一個資料夾（entry、transactions、insights、manage、settings），只依賴 `src/data` 與 `src/ui`，彼此不互相 import。每個功能對外只匯出頁面元件，由 `src/app` 組裝路由。
