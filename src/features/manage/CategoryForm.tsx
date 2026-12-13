import { useState } from 'react'
import type { FormEvent } from 'react'
import { archiveCategory, createCategory, updateCategory } from '../../data'
import type { Category, CategoryColor, CategoryKind } from '../../data'
import { BottomSheet, Button, CategoryIcon } from '../../ui'
import { TextField } from './Field'
import { errorMessage } from './messages'
import { CATEGORY_ICON_OPTIONS, KIND_LABELS } from './palette'
import { ColorPicker, IconPicker } from './Pickers'

interface CategoryFormProps {
  /** 新增時的類型；編輯時以分類本身為準 */
  kind: CategoryKind
  /** 不給為新增 */
  category?: Category
  /** 同類型最後一個未封存分類不可封存，避免記帳時沒有分類可選 */
  canArchive: boolean
  onClose: () => void
}

/** 新增／編輯分類的底部面板 */
export function CategoryForm({
  kind: newKind,
  category,
  canArchive,
  onClose,
}: CategoryFormProps) {
  const kind = category?.kind ?? newKind
  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState<string>(
    category?.icon ?? (kind === 'expense' ? '📦' : '💰'),
  )
  const [color, setColor] = useState<CategoryColor>(category?.color ?? 'blue')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const formId = category ? `category-form-${category.id}` : 'category-form-new'

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('請輸入分類名稱')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (category) {
        await updateCategory(category.id, { name: trimmed, icon, color })
      } else {
        await createCategory({ name: trimmed, kind, icon, color })
      }
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  async function onArchive() {
    if (!category) return
    setSaving(true)
    try {
      await archiveCategory(category.id)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={
        category
          ? `編輯${KIND_LABELS[kind]}分類`
          : `新增${KIND_LABELS[kind]}分類`
      }
      action={
        <div className="flex items-center">
          <Button variant="plain" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" form={formId} variant="plain" disabled={saving}>
            儲存
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={onSubmit}
        noValidate
        className="space-y-5 px-4 pt-2 pb-4"
      >
        <div className="flex items-end gap-3">
          <CategoryIcon icon={icon} color={color} size="lg" />
          <div className="flex-1">
            <TextField
              label="名稱"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={kind === 'expense' ? '例如：寵物' : '例如：利息'}
              autoComplete="off"
              maxLength={20}
            />
          </div>
        </div>
        <IconPicker
          label="圖示"
          options={CATEGORY_ICON_OPTIONS}
          value={icon}
          onChange={(next) => {
            if (next) setIcon(next)
          }}
        />
        <ColorPicker
          label="顏色"
          value={color}
          onChange={(next) => {
            if (next) setColor(next)
          }}
        />
        {error && (
          <p role="alert" className="text-subhead text-danger">
            {error}
          </p>
        )}
        {category && (
          <div className="space-y-1.5 pt-2">
            <Button
              variant="danger"
              block
              disabled={!canArchive || saving}
              onClick={onArchive}
            >
              封存分類
            </Button>
            <p className="text-footnote text-muted">
              {canArchive
                ? '封存後不會出現在記帳選單，舊交易照常顯示，之後可以取消封存。'
                : `至少要保留一個${KIND_LABELS[kind]}分類，所以無法封存。`}
            </p>
          </div>
        )}
      </form>
    </BottomSheet>
  )
}
