import { useId, useState, type ReactNode } from 'react'
import type { Account, Category, Id, TransactionType } from '../../data'
import { BottomSheet, Button, SegmentedControl, cx } from '../../ui'
import { EMPTY_FILTER_OPTIONS, type FilterOptions } from './filters'

export type PeriodKind = 'month' | 'all' | 'range'

export interface FilterDraft {
  options: FilterOptions
  periodKind: PeriodKind
  from: string
  to: string
}

export interface FilterSheetProps {
  open: boolean
  initial: FilterDraft
  categories: readonly Category[]
  accounts: readonly Account[]
  onApply: (draft: FilterDraft) => void
  onClose: () => void
}

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
  { value: 'transfer', label: '轉帳' },
]

const PERIOD_OPTIONS = [
  { value: 'month', label: '依月份' },
  { value: 'all', label: '全部' },
  { value: 'range', label: '自訂' },
] as const

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value]
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-subhead transition-colors',
        pressed ? 'bg-brand text-on-brand' : 'bg-fill text-fg',
      )}
    >
      {children}
    </button>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="px-4 pt-4">
      <h3 id={id} className="mb-2 text-footnote text-muted">
        {title}
      </h3>
      {children}
    </div>
  )
}

/** 篩選面板（畫面 3）：類型、期間、分類、帳戶 */
export function FilterSheet(props: FilterSheetProps) {
  if (!props.open) return null
  // 每次打開都從目前條件重新開始編輯
  return <FilterSheetBody {...props} />
}

function FilterSheetBody({
  initial,
  categories,
  accounts,
  onApply,
  onClose,
}: FilterSheetProps) {
  const [draft, setDraft] = useState<FilterDraft>(initial)
  const { options } = draft

  const setOptions = (patch: Partial<FilterOptions>) =>
    setDraft((d) => ({ ...d, options: { ...d.options, ...patch } }))

  // 只選轉帳時沒有分類可選；只選收入或支出時只列該種分類
  const kinds = options.types.filter((t) => t !== 'transfer')
  const showCategories = !(options.types.length > 0 && kinds.length === 0)
  const visibleCategories = categories.filter(
    (c) => kinds.length === 0 || kinds.includes(c.kind),
  )

  const selectCategory = (id: Id) =>
    setOptions({ categoryIds: toggle(options.categoryIds, id) })

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="篩選"
      action={
        <Button
          variant="plain"
          onClick={() => {
            // 被類型排除而看不到的分類不算數
            const visible = new Set(
              showCategories ? visibleCategories.map((c) => c.id) : [],
            )
            onApply({
              ...draft,
              options: {
                ...options,
                categoryIds: options.categoryIds.filter((id) =>
                  visible.has(id),
                ),
              },
            })
          }}
        >
          套用
        </Button>
      }
      footer={
        <div className="flex gap-3 px-4 pt-3 pb-3">
          <Button variant="secondary" block onClick={onClose}>
            取消
          </Button>
          <Button
            variant="secondary"
            block
            onClick={() =>
              setDraft((d) => ({
                ...d,
                options: EMPTY_FILTER_OPTIONS,
                periodKind: 'month',
              }))
            }
          >
            全部清除
          </Button>
        </div>
      }
    >
      <Section title="類型">
        <div className="flex flex-wrap gap-2">
          {TYPE_OPTIONS.map((t) => (
            <Chip
              key={t.value}
              pressed={options.types.includes(t.value)}
              onClick={() =>
                setOptions({ types: toggle(options.types, t.value) })
              }
            >
              {t.label}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="期間">
        <SegmentedControl
          label="期間"
          options={PERIOD_OPTIONS}
          value={draft.periodKind}
          onChange={(periodKind) => setDraft((d) => ({ ...d, periodKind }))}
        />
        {draft.periodKind === 'range' && (
          <div className="mt-3 flex items-center gap-2">
            <label className="flex flex-1 flex-col text-footnote text-muted">
              起日
              <input
                type="date"
                value={draft.from}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, from: e.target.value }))
                }
                className="mt-1 min-h-11 rounded-lg bg-fill px-3 text-callout text-fg"
              />
            </label>
            <label className="flex flex-1 flex-col text-footnote text-muted">
              迄日
              <input
                type="date"
                value={draft.to}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, to: e.target.value }))
                }
                className="mt-1 min-h-11 rounded-lg bg-fill px-3 text-callout text-fg"
              />
            </label>
          </div>
        )}
      </Section>

      {showCategories && (
        <Section title="分類">
          <div className="flex flex-wrap gap-2">
            {visibleCategories.map((c) => (
              <Chip
                key={c.id}
                pressed={options.categoryIds.includes(c.id)}
                onClick={() => selectCategory(c.id)}
              >
                <span aria-hidden="true">{c.icon}</span>
                {c.name}
                {c.archived && <span className="text-caption">（已封存）</span>}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      <Section title="帳戶">
        <div className="flex flex-wrap gap-2 pb-2">
          {accounts.map((a) => (
            <Chip
              key={a.id}
              pressed={options.accountIds.includes(a.id)}
              onClick={() =>
                setOptions({ accountIds: toggle(options.accountIds, a.id) })
              }
            >
              {a.name}
              {a.archived && <span className="text-caption">（已封存）</span>}
            </Chip>
          ))}
        </div>
      </Section>
    </BottomSheet>
  )
}
