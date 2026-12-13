# src/data

資料層（T2）：Dexie（IndexedDB）schema、型別、CRUD、統計函式與 React hooks。

**畫面與功能只從 `src/data`（`index.ts`）import，不直接使用 Dexie。**

## 約定

- 金額一律是整數最小單位（`MinorUnits`）：TWD 以元、USD 以分。交易金額永遠為正，收支方向看 `type`。
- 交易日是 `'YYYY-MM-DD'` 字串（本機時區的那一天），月份是 `'YYYY-MM'`；用 `dates.ts` 的 `today()`、`monthRange()` 等函式處理。
- 轉帳是一筆交易：`accountId` 轉出、`toAccountId` 轉入、`categoryId` 為 `null`；不算收入也不算支出。
- 帳戶與分類只能封存，不能刪除；交易是軟刪除（`deletedAt`），可用 `restoreTransaction` 復原。
- 帳戶餘額不存欄位，由「初始餘額 + 收入 − 支出 − 轉出 + 轉入」即時計算。
- 每筆資料都有 `id`（UUID）、`createdAt`、`updatedAt`、`deletedAt`，為 v1.1 同步預留。
- 分類 `icon` 是一個 emoji，`color` 是調色盤色名（`CategoryColor`），色碼由 `src/ui` 對照。
- 金額顯示格式化由 `src/ui` 負責；這裡只提供換算（`currencyDigits`、`toMinorUnits`、`fromMinorUnits`、`parseAmountInput`）。
- 可預期的錯誤丟 `DataError`，畫面依 `code` 顯示訊息（見 `errors.ts`）。

## 對外函式

| 檔案                   | 內容                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `types.ts`             | 所有資料型別                                                                                       |
| `setup.ts`             | `initDatabase()`（首次建立「現金」與內建分類）、`clearAllData()`                                   |
| `accounts.ts`          | 帳戶 CRUD、封存、排序、`getAccountBalance`、`getAccountBalances`                                   |
| `categories.ts`        | 分類 CRUD、封存、排序                                                                              |
| `transactions.ts`      | `listTransactions(filter)`、新增、編輯、軟刪除、復原                                               |
| `budgets.ts`           | 每月整體預算                                                                                       |
| `settings.ts`          | `getSettings`、`updateSettings`（週起始日、上次備份時間、PIN 雜湊等）                              |
| `stats.ts`             | `getMonthSummary`、`getCategoryTotals`、`getDailyTotals`、`getMonthlyTrend`、`getBudgetStatus`     |
| `backup.ts`            | `exportBackup`、`parseBackup`、`restoreBackup`（取代或合併）                                       |
| `sampleData.ts`        | `seedSampleData()` 填入範例資料                                                                    |
| `hooks.ts`             | `useAccounts`、`useTransactions`、`useMonthSummary` 等 `useLiveQuery` 包裝，載入中回傳 `undefined` |
| `money.ts`、`dates.ts` | 金額換算與日期工具                                                                                 |
| `builtinCategories.ts` | 內建分類清單 `BUILTIN_CATEGORIES`                                                                  |
