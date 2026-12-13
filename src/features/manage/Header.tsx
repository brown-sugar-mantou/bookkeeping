import { Link } from 'react-router'
import { ChevronLeftIcon, IconButton, PageHeader, PlusIcon } from '../../ui'

interface ManageHeaderProps {
  title: string
  addLabel: string
  onAdd: () => void
}

/** 子頁標題：左上返回設定、右上新增 */
export function ManageHeader({ title, addLabel, onAdd }: ManageHeaderProps) {
  return (
    <PageHeader
      title={title}
      leading={
        <Link
          to="/settings"
          className="flex min-h-11 items-center pr-2 text-body text-brand"
        >
          <ChevronLeftIcon size={22} />
          設定
        </Link>
      }
      actions={
        <IconButton label={addLabel} onClick={onAdd}>
          <PlusIcon size={22} />
        </IconButton>
      }
    />
  )
}
