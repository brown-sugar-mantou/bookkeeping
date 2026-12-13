import { BUILTIN_CATEGORIES } from '../data/builtinCategories'
import { useEffect, useState, type ReactNode } from 'react'
import { Amount } from './Amount'
import { BottomSheet } from './BottomSheet'
import { Button, IconButton } from './Button'
import { CategoryIcon, ColorDot } from './CategoryIcon'
import { CATEGORY_COLORS } from './colors'
import { EmptyState } from './EmptyState'
import { FilterIcon, PlusIcon, SearchIcon, TrashIcon } from './icons'
import { ListGroup, ListRow } from './List'
import { PageHeader } from './PageHeader'
import { SegmentedControl } from './SegmentedControl'

/*
 * 元件展示頁（只在開發模式掛上路由 #/ui）。
 * 上方可切換整頁主題；「淺色／深色並排」區塊同時顯示兩種主題，方便比對。
 */

// 展示用：前 8 個內建分類
const SAMPLE_CATEGORIES = BUILTIN_CATEGORIES.slice(0, 8)

type Theme = 'system' | 'light' | 'dark'
type Kind = 'expense' | 'income' | 'transfer'

const TEXT_STYLES = [
  ['text-large-title', 'Large Title 34'],
  ['text-title', 'Title 28'],
  ['text-title-2', 'Title 2 22'],
  ['text-headline', 'Headline 17'],
  ['text-body', 'Body 17'],
  ['text-callout', 'Callout 16'],
  ['text-subhead', 'Subhead 15'],
  ['text-footnote', 'Footnote 13'],
  ['text-caption', 'Caption 12'],
] as const

const TOKENS = [
  ['bg-bg', 'bg'],
  ['bg-surface', 'surface'],
  ['bg-surface-2', 'surface-2'],
  ['bg-fill', 'fill'],
  ['bg-selected', 'selected'],
  ['bg-fg', 'fg'],
  ['bg-muted', 'muted'],
  ['bg-separator', 'separator'],
  ['bg-brand', 'brand'],
  ['bg-income', 'income'],
  ['bg-expense', 'expense'],
  ['bg-transfer', 'transfer'],
  ['bg-warning', 'warning'],
] as const

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 px-4 text-title-2">{title}</h2>
      {children}
    </section>
  )
}

/** 淺色／深色各渲染一次的靜態元件組。 */
function Gallery() {
  return (
    <div className="space-y-5 py-4">
      <div className="mx-4 grid grid-cols-4 gap-2">
        {TOKENS.map(([cls, name]) => (
          <div key={name} className="text-center">
            <div
              className={`h-10 rounded-lg ring-1 ring-separator ring-inset ${cls}`}
            />
            <div className="mt-1 truncate text-caption text-muted">{name}</div>
          </div>
        ))}
      </div>

      <ListGroup header="本月">
        <ListRow
          title="收入"
          trailing={<Amount value={52000} kind="income" />}
        />
        <ListRow
          title="支出"
          trailing={<Amount value={31480} kind="expense" />}
        />
        <ListRow title="結餘" trailing={<Amount value={-1520} />} />
      </ListGroup>

      <ListGroup header="12月13日 星期日" footer="點一下可以編輯">
        <ListRow
          leading={<CategoryIcon icon="🍜" color="orange" />}
          title="午餐"
          subtitle="餐飲・現金"
          trailing={<Amount value={150} kind="expense" />}
          onClick={() => {}}
          chevron={false}
        />
        <ListRow
          leading={<CategoryIcon icon="🔁" color="gray" />}
          title="轉帳"
          subtitle="銀行 → 現金"
          trailing={<Amount value={3000} kind="transfer" />}
          onClick={() => {}}
          chevron={false}
        />
        <ListRow
          leading={<CategoryIcon icon="💰" color="green" />}
          title="薪水"
          subtitle="薪資・銀行"
          trailing={<Amount value={52000} kind="income" />}
          onClick={() => {}}
          chevron={false}
        />
      </ListGroup>

      <div className="mx-4 rounded-card bg-warning-soft p-4 text-subhead text-warning">
        已經 9 天沒有備份了，建議現在備份到 iCloud 雲端硬碟。
      </div>
    </div>
  )
}

export function Showcase() {
  const [theme, setTheme] = useState<Theme>('system')
  const [kind, setKind] = useState<Kind>('expense')
  const [sheetOpen, setSheetOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') delete root.dataset.theme
    else root.dataset.theme = theme
    return () => {
      delete root.dataset.theme
    }
  }, [theme])

  return (
    <div className="min-h-full bg-bg pt-safe pb-safe-8 text-fg">
      <PageHeader
        title="元件展示"
        actions={
          <IconButton label="新增" onClick={() => setSheetOpen(true)}>
            <PlusIcon />
          </IconButton>
        }
      />
      <p className="px-4 text-subhead text-muted">
        只在開發模式出現（#/ui）。功能頁面請從 src/ui 匯入這些元件。
      </p>

      <div className="mx-4 mt-4">
        <SegmentedControl
          label="主題"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'system', label: '跟隨系統' },
            { value: 'light', label: '淺色' },
            { value: 'dark', label: '深色' },
          ]}
        />
      </div>

      <Section title="淺色／深色並排">
        <div className="grid gap-px md:grid-cols-2">
          <div data-theme="light" className="bg-bg text-fg">
            <p className="px-4 pt-3 text-footnote text-muted">淺色</p>
            <Gallery />
          </div>
          <div data-theme="dark" className="bg-bg text-fg">
            <p className="px-4 pt-3 text-footnote text-muted">深色</p>
            <Gallery />
          </div>
        </div>
      </Section>

      <Section title="字級">
        <div className="mx-4 space-y-1 rounded-card bg-surface p-4">
          {TEXT_STYLES.map(([cls, label]) => (
            <p key={cls} className={cls}>
              {label}・記帳
            </p>
          ))}
        </div>
      </Section>

      <Section title="按鈕">
        <div className="mx-4 space-y-3">
          <Button block size="lg">
            儲存
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button>主要</Button>
            <Button variant="secondary">次要</Button>
            <Button variant="plain">純文字</Button>
            <Button variant="danger" icon={<TrashIcon size={18} />}>
              刪除
            </Button>
            <Button disabled>停用</Button>
          </div>
          <div className="flex gap-1">
            <IconButton label="搜尋">
              <SearchIcon />
            </IconButton>
            <IconButton label="篩選" variant="filled">
              <FilterIcon size={20} />
            </IconButton>
            <IconButton label="新增" variant="filled">
              <PlusIcon size={20} />
            </IconButton>
          </div>
        </div>
      </Section>

      <Section title="分段切換">
        <div className="mx-4">
          <SegmentedControl
            label="交易類型"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'expense', label: '支出' },
              { value: 'income', label: '收入' },
              { value: 'transfer', label: '轉帳' },
            ]}
          />
        </div>
      </Section>

      <Section title="金額">
        <div className="mx-4 space-y-2 rounded-card bg-surface p-4">
          <Amount value={1234567} size="xl" />
          <div>
            <Amount value={31480} kind="expense" size="lg" />
          </div>
          <div className="flex flex-wrap gap-4">
            <Amount value={52000} kind="income" />
            <Amount value={150} kind="expense" />
            <Amount value={3000} kind="transfer" />
            <Amount value={-1520} />
            <Amount value={123456} currency="USD" />
            <Amount value={0} kind="expense" />
          </div>
        </div>
      </Section>

      <Section title="分類圖示與調色盤">
        <div className="mx-4 rounded-card bg-surface p-4">
          <div className="grid grid-cols-4 gap-y-4">
            {SAMPLE_CATEGORIES.map((c) => (
              <div key={c.key} className="flex flex-col items-center gap-1">
                <CategoryIcon icon={c.icon} color={c.color} size="lg" />
                <span className="text-footnote">{c.name}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {CATEGORY_COLORS.map((c) => (
              <span key={c.key} className="flex items-center gap-1">
                <ColorDot color={c.key} />
                <span className="text-caption text-muted">{c.label}</span>
              </span>
            ))}
          </div>
        </div>
      </Section>

      <Section title="列表">
        <ListGroup header="設定" footer="列表列最小高度 44 pt。">
          <ListRow title="帳戶管理" to="/ui" />
          <ListRow title="分類管理" onClick={() => {}} />
          <ListRow title="版本" trailing="0.1.0" />
          <ListRow title="清除所有資料" destructive onClick={() => {}} />
        </ListGroup>
      </Section>

      <Section title="空狀態">
        <div className="mx-4 rounded-card bg-surface">
          <EmptyState
            icon="🧾"
            title="這個月還沒有記帳"
            description="點下方按鈕記下第一筆支出或收入。"
            action={<Button onClick={() => setSheetOpen(true)}>記一筆</Button>}
          />
        </div>
      </Section>

      <Section title="底部面板">
        <div className="mx-4">
          <Button variant="secondary" block onClick={() => setSheetOpen(true)}>
            打開底部面板
          </Button>
        </div>
      </Section>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="記一筆"
        footer={
          <div className="p-4">
            <Button block size="lg" onClick={() => setSheetOpen(false)}>
              儲存
            </Button>
          </div>
        }
      >
        <div className="space-y-4 p-4">
          <SegmentedControl
            label="交易類型"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'expense', label: '支出' },
              { value: 'income', label: '收入' },
              { value: 'transfer', label: '轉帳' },
            ]}
          />
          <div className="text-right">
            <Amount
              value={150}
              kind={kind === 'expense' ? 'expense' : kind}
              size="xl"
              unsigned
            />
          </div>
          <div className="grid grid-cols-4 gap-y-4">
            {SAMPLE_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className="flex min-h-11 flex-col items-center gap-1 rounded-xl active:bg-fill"
              >
                <CategoryIcon icon={c.icon} color={c.color} size="lg" />
                <span className="text-footnote">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}
