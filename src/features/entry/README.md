# src/features/entry

記一筆／編輯交易（T3）：全域底部面板，由 `app/Layout` 放置 `EntrySheet`。

## 開啟方式（網址約定）

其他功能不必 import 這個資料夾，直接在目前路徑加查詢參數：

- 新增：`?entry=new`，例如 `<Link to={{ search: '?entry=new' }}>`
- 編輯：`?entry=<交易 id>`，例如 `navigate({ search: '?entry=' + tx.id })`

關閉面板時會移除 `entry` 參數，保留其他參數。

## 檔案

| 檔案                  | 內容                                                         |
| --------------------- | ------------------------------------------------------------ |
| `amountExpression.ts` | 金額鍵盤算式（數字、小數點、加減）與計算                     |
| `entryDraft.ts`       | 表單狀態、預設值（最近用過的帳戶與分類）、驗證與轉成資料輸入 |
| `AmountKeypad.tsx`    | 自訂金額鍵盤，不彈出系統鍵盤                                 |
| `EntryForm.tsx`       | 面板內容：收支轉切換、金額、分類格、帳戶、日期、備註         |
| `EntrySheet.tsx`      | 讀網址參數與資料層 hooks，儲存、刪除後關閉                   |
