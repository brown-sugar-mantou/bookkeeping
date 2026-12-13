import type { Account, Category, Id, Transaction } from '../../data'
import { Amount, CategoryIcon, ListRow } from '../../ui'
import { shortDate } from './month'

/** 交易的一列（首頁最近交易、分類明細共用）。點擊開啟 T3 的編輯面板。 */
export function TransactionRow({
  tx,
  categories,
  accounts,
  showDate = true,
}: {
  tx: Transaction
  categories: Map<Id, Category>
  accounts: Map<Id, Account>
  showDate?: boolean
}) {
  const accountName = (id: Id) => accounts.get(id)?.name ?? '未知帳戶'
  let title: string
  let icon: string
  let color: string | null
  if (tx.type === 'transfer') {
    title = '轉帳'
    icon = '🔁'
    color = 'blue'
  } else {
    const category = categories.get(tx.categoryId)
    title = category?.name ?? '未分類'
    icon = category?.icon ?? '❓'
    color = category?.color ?? 'gray'
  }
  const account =
    tx.type === 'transfer'
      ? `${accountName(tx.accountId)} → ${accountName(tx.toAccountId)}`
      : accountName(tx.accountId)
  const subtitle = [showDate ? shortDate(tx.date) : null, tx.note || account]
    .filter(Boolean)
    .join(' · ')

  return (
    <ListRow
      to={`?entry=${encodeURIComponent(tx.id)}`}
      chevron={false}
      leading={<CategoryIcon icon={icon} color={color} />}
      title={title}
      subtitle={subtitle}
      trailing={
        <Amount value={tx.amount} currency={tx.currency} kind={tx.type} />
      }
    />
  )
}
