# src/ui

設計系統（T8）。功能頁面只從 `src/ui` 匯入（`import { Button, ListRow } from '../../ui'`），不自己寫顏色或尺寸。

展示頁：`npm run dev` 後開 http://localhost:5173/bookkeeping/#/ui（只在開發模式存在），淺色與深色並排顯示。

## 規則

- **顏色只用語意 token**：`bg-bg`（頁面底色）、`bg-surface`（卡片、列表）、`bg-surface-2`（底部面板）、`bg-fill`（灰色按鈕底）、`text-fg`、`text-muted`、`border-separator`、`text-brand`、`text-income`、`text-expense`、`text-transfer`、`text-danger`。不要寫 `gray-900` 或 `dark:`，深色模式會自動切換。
- **強制主題**：在任何元素加 `data-theme="light"` 或 `"dark"`（之後若要做「深色模式」設定，加在 `<html>` 上即可）。
- **字級**（iOS 預設大小）：`text-large-title` 34、`text-title` 28、`text-title-2` 22、`text-headline` 17 粗、`text-body` 17、`text-callout` 16、`text-subhead` 15、`text-footnote` 13、`text-caption` 12。輸入框至少 `text-callout`（16px），否則 iOS 會自動放大畫面。
- **安全區域**：`pt-safe`、`pb-safe`、`px-safe`；`pb-safe-4` 表示「安全區域與 1rem 取大者」。分頁內容的上方與左右已由 `app/Layout` 處理，底部面板自己處理底部。
- **觸控區至少 44×44 pt**：`Button`、`IconButton`、`ListRow`、`SegmentedControl` 都已符合；自己做可點擊元素時加 `min-h-11 min-w-11`。e2e/ui.spec.ts 會在展示頁量測。
- **金額**一律是整數最小單位，用 `<Amount>` 或 `formatAmount()` 顯示，不要自己 `toLocaleString`。

## 元件

| 元件                            | 用途                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `Button`                        | 主要／次要／純文字／危險按鈕，`size="lg"` 給「儲存」                           |
| `IconButton`                    | 只有圖示的按鈕，`label` 必填                                                   |
| `ListGroup`、`ListRow`          | iOS 設定風格列表；`onClick` 變按鈕、`to` 變連結                                |
| `BottomSheet`                   | 底部面板（記一筆、篩選）；Esc／點背景關閉、焦點鎖在面板內                      |
| `SegmentedControl`              | 支出／收入／轉帳切換（radio 群組）                                             |
| `Amount`                        | 金額：`kind="expense"` 紅色 -$150、`income` 綠色 +$150、`transfer` 藍色        |
| `CategoryIcon`、`ColorDot`      | 分類 emoji 圓形圖示、色點；`color` 為色名（同 `Category.color`）               |
| `EmptyState`                    | 無資料／無搜尋結果                                                             |
| `PageHeader`                    | 分頁大標題 + 右上動作                                                          |
| `formatAmount`、`categoryColor` | 金額格式化（TWD 0 位、USD 2 位）、色名 → CSS 顏色（可給 Recharts）             |
| `*Icon`                         | 線條圖示：Home、List、Chart、Gear、Plus、Search、Filter、Trash、Chevron、Close |

App 圖示原稿在 `scripts/icon.svg`，修改後執行 `npm run icons`。
