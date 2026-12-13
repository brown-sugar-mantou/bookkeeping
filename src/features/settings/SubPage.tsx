import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronLeftIcon, PageHeader } from '../../ui'

/** 設定子頁的外框：左上「設定」返回鍵 + 大標題 */
export function SubPage({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="pb-8">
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
      />
      <div className="mt-2 space-y-8">{children}</div>
    </section>
  )
}
