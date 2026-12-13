/**
 * 資料層型別：所有功能以這裡為契約。
 *
 * 約定：
 * - 金額一律是「整數最小單位」（TWD 以元、USD 以分），型別為 MinorUnits。
 * - 交易日是 'YYYY-MM-DD' 字串（使用者看到的那一天，不含時區）；
 *   建立／更新／刪除時間是毫秒時間戳。
 * - 每筆資料都有 id（UUID）、createdAt、updatedAt、deletedAt，為 v1.1 同步預留。
 */

/** UUID 字串 */
export type Id = string
/** 交易日，格式 'YYYY-MM-DD' */
export type DateString = string
/** 月份，格式 'YYYY-MM' */
export type MonthString = string
/** 毫秒時間戳（Date.now()） */
export type Timestamp = number
/** ISO 4217 幣別代碼；MVP 只用 'TWD' */
export type CurrencyCode = string
/** 整數最小單位金額 */
export type MinorUnits = number

/** 每張表共用的欄位，供軟刪除與日後同步 */
export interface Syncable {
  id: Id
  createdAt: Timestamp
  updatedAt: Timestamp
  /** 軟刪除時間；null 表示未刪除 */
  deletedAt: Timestamp | null
}

/** 調色盤色名；實際色碼（淺色／深色）由 src/ui 對照 */
export type CategoryColor =
  | 'red'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'teal'
  | 'cyan'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'gray'

// ---------- 帳戶 ----------

export type AccountType = 'cash' | 'bank' | 'credit' | 'ewallet'

export interface Account extends Syncable {
  name: string
  type: AccountType
  currency: CurrencyCode
  /** 開帳時的餘額；信用卡欠款用負數 */
  initialBalance: MinorUnits
  /** 一個 emoji；未設定時由 ui 依 type 顯示預設圖示 */
  icon: string | null
  color: CategoryColor | null
  /** 排序，越小越前面 */
  order: number
  archived: boolean
}

export interface NewAccountInput {
  name: string
  type: AccountType
  /** 預設 'TWD' */
  currency?: CurrencyCode
  /** 預設 0 */
  initialBalance?: MinorUnits
  icon?: string | null
  color?: CategoryColor | null
}

export type AccountPatch = Partial<
  Pick<Account, 'name' | 'type' | 'initialBalance' | 'icon' | 'color'>
>

// ---------- 分類 ----------

export type CategoryKind = 'expense' | 'income'

export interface Category extends Syncable {
  name: string
  kind: CategoryKind
  /** 一個 emoji，例如 '🍜' */
  icon: string
  color: CategoryColor
  order: number
  archived: boolean
  /** 內建分類的穩定代號（例如 'food'）；使用者自建為 null */
  builtinKey: string | null
}

export interface NewCategoryInput {
  name: string
  kind: CategoryKind
  icon: string
  color: CategoryColor
}

/** 分類建立後不可改 kind，避免舊交易的收支類型錯亂 */
export type CategoryPatch = Partial<Pick<Category, 'name' | 'icon' | 'color'>>

// ---------- 交易 ----------

export type TransactionType = 'expense' | 'income' | 'transfer'

interface TransactionBase extends Syncable {
  /** 交易日 'YYYY-MM-DD' */
  date: DateString
  /** 一律為正整數；收支方向由 type 決定 */
  amount: MinorUnits
  currency: CurrencyCode
  /** 備註，可為空字串 */
  note: string
}

export interface ExpenseTransaction extends TransactionBase {
  type: 'expense'
  accountId: Id
  categoryId: Id
  toAccountId: null
}

export interface IncomeTransaction extends TransactionBase {
  type: 'income'
  accountId: Id
  categoryId: Id
  toAccountId: null
}

/** 轉帳是一筆交易：從 accountId 轉到 toAccountId，不屬於任何分類 */
export interface TransferTransaction extends TransactionBase {
  type: 'transfer'
  accountId: Id
  toAccountId: Id
  categoryId: null
}

export type Transaction =
  ExpenseTransaction | IncomeTransaction | TransferTransaction

export type NewTransactionInput =
  | {
      type: 'expense' | 'income'
      date: DateString
      amount: MinorUnits
      accountId: Id
      categoryId: Id
      note?: string
      /** 預設為帳戶幣別 */
      currency?: CurrencyCode
    }
  | {
      type: 'transfer'
      date: DateString
      amount: MinorUnits
      accountId: Id
      toAccountId: Id
      note?: string
      currency?: CurrencyCode
    }

export interface TransactionFilter {
  /** 起日（含），'YYYY-MM-DD' */
  from?: DateString
  /** 迄日（含），'YYYY-MM-DD' */
  to?: DateString
  /** 指定月份，與 from/to 同時給時取交集 */
  month?: MonthString
  types?: TransactionType[]
  categoryIds?: Id[]
  /** 交易的 accountId 或 toAccountId 符合任一即可 */
  accountIds?: Id[]
  /** 備註關鍵字，不分大小寫 */
  search?: string
  /** 預設 false：不含已軟刪除的交易 */
  includeDeleted?: boolean
  /** 最多回傳幾筆；預設不限 */
  limit?: number
}

// ---------- 預算 ----------

/**
 * 每月整體預算。可隨時間調整：某月份適用 effectiveFrom ≤ 該月的最新一筆。
 * categoryId 為 v1.1 分類預算預留，MVP 一律為 null。
 */
export interface Budget extends Syncable {
  effectiveFrom: MonthString
  /** null 表示從該月起不設預算 */
  amount: MinorUnits | null
  currency: CurrencyCode
  categoryId: Id | null
}

// ---------- 設定 ----------

export interface AppSettings {
  /** 0 = 週日，1 = 週一 */
  weekStartsOn: 0 | 1
  /** MVP 固定 'TWD' */
  baseCurrency: CurrencyCode
  /** 上次成功備份的時間；從未備份為 null */
  lastBackupAt: Timestamp | null
  /** 超過幾天未備份就提醒，預設 7 */
  backupReminderDays: number
  /** PIN 雜湊值（由 T7 計算，資料層只負責存）；未設定為 null */
  pinHash: string | null
  pinSalt: string | null
  /** navigator.storage.persist() 的結果；未請求為 null */
  storagePersisted: boolean | null
}

/** settings 表的一列：key 對應 AppSettings 的欄位 */
export interface SettingRow {
  key: keyof AppSettings
  value: unknown
  updatedAt: Timestamp
}

// ---------- 統計 ----------

export interface MonthSummary {
  month: MonthString
  income: MinorUnits
  expense: MinorUnits
  /** income − expense */
  net: MinorUnits
  /** 不含轉帳的交易筆數 */
  count: number
}

export interface CategoryTotal {
  categoryId: Id
  total: MinorUnits
  count: number
}

export interface DailyTotal {
  date: DateString
  income: MinorUnits
  expense: MinorUnits
}

export interface MonthlyTotal {
  month: MonthString
  income: MinorUnits
  expense: MinorUnits
}

export interface BudgetStatus {
  month: MonthString
  /** 該月適用預算；未設定為 null */
  budget: MinorUnits | null
  spent: MinorUnits
  /** budget − spent；未設定預算為 null；超支為負數 */
  remaining: MinorUnits | null
  /** spent / budget；未設定預算或預算為 0 時為 null */
  ratio: number | null
}

// ---------- 備份 ----------

export const BACKUP_FORMAT = 'bookkeeping-backup'

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  /** 備份檔格式版本，與 Dexie schema 版本對應 */
  version: number
  exportedAt: Timestamp
  appVersion: string
  accounts: Account[]
  categories: Category[]
  /** 含已軟刪除的交易，還原後可繼續復原 */
  transactions: Transaction[]
  budgets: Budget[]
  settings: Partial<AppSettings>
}

/** replace：清空後寫入；merge：依 id 合併，updatedAt 較新者勝 */
export type RestoreMode = 'replace' | 'merge'

export interface RestoreResult {
  accounts: number
  categories: number
  transactions: number
  budgets: number
}
