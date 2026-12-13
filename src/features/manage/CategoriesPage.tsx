import { useState } from 'react'
import { reorderCategories, unarchiveCategory, useCategories } from '../../data'
import type { CategoryKind } from '../../data'
import {
  Button,
  CategoryIcon,
  EmptyState,
  ListGroup,
  ListRow,
  SegmentedControl,
} from '../../ui'
import { CategoryForm } from './CategoryForm'
import { KIND_LABELS } from './palette'
import { ManageHeader } from './Header'
import { Row } from './Row'
import { SortableList } from './SortableList'

type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null

const KIND_OPTIONS = [
  { value: 'expense', label: KIND_LABELS.expense },
  { value: 'income', label: KIND_LABELS.income },
] as const

/** 畫面 10：分類管理 */
export function CategoriesPage() {
  const [kind, setKind] = useState<CategoryKind>('expense')
  const categories = useCategories({ kind, includeArchived: true })
  const [editing, setEditing] = useState<Editing>(null)

  const active = categories?.filter((c) => !c.archived) ?? []
  const archived = categories?.filter((c) => c.archived) ?? []
  const editingCategory =
    editing?.kind === 'edit'
      ? categories?.find((c) => c.id === editing.id)
      : undefined

  return (
    <div className="pb-8">
      <ManageHeader
        title="分類"
        addLabel={`新增${KIND_LABELS[kind]}分類`}
        onAdd={() => setEditing({ kind: 'new' })}
      />

      <div className="mx-4 mb-4">
        <SegmentedControl
          label="分類類型"
          options={KIND_OPTIONS}
          value={kind}
          onChange={(next) => {
            setKind(next)
            setEditing(null)
          }}
        />
      </div>

      {categories === undefined ? null : (
        <div className="space-y-6">
          {active.length === 0 ? (
            <EmptyState
              icon="🗂️"
              title={`還沒有${KIND_LABELS[kind]}分類`}
              action={
                <Button onClick={() => setEditing({ kind: 'new' })}>
                  新增分類
                </Button>
              }
            />
          ) : (
            <section className="mx-4">
              <SortableList
                label={`${KIND_LABELS[kind]}分類`}
                items={active}
                getName={(c) => c.name}
                onReorder={(ids) => reorderCategories(kind, ids)}
                renderItem={(category) => (
                  <Row
                    leading={
                      <CategoryIcon
                        icon={category.icon}
                        color={category.color}
                      />
                    }
                    title={category.name}
                    onClick={() =>
                      setEditing({ kind: 'edit', id: category.id })
                    }
                  />
                )}
              />
              <p className="mt-1.5 px-4 text-footnote text-muted">
                按住右側 ☰ 拖曳調整順序，記帳時的分類格會照這個順序。
              </p>
            </section>
          )}

          {archived.length > 0 && (
            <ListGroup
              header={`已封存（${archived.length}）`}
              footer="已封存的分類不會出現在記帳選單，舊交易照常顯示。"
            >
              {archived.map((category) => (
                <ListRow
                  key={category.id}
                  leading={
                    <CategoryIcon icon={category.icon} color={category.color} />
                  }
                  title={category.name}
                  trailing={
                    <Button
                      variant="plain"
                      onClick={() => void unarchiveCategory(category.id)}
                      aria-label={`取消封存「${category.name}」`}
                    >
                      取消封存
                    </Button>
                  }
                />
              ))}
            </ListGroup>
          )}
        </div>
      )}

      {editing && (editing.kind === 'new' || editingCategory) && (
        <CategoryForm
          key={editing.kind === 'edit' ? editing.id : `new-${kind}`}
          kind={kind}
          category={editingCategory}
          canArchive={active.length > 1}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
