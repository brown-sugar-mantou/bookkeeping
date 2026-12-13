import { useState } from 'react'
import {
  reorderAccounts,
  unarchiveAccount,
  useAccountBalances,
  useAccounts,
} from '../../data'
import type { Account } from '../../data'
import { Amount, Button, CategoryIcon, ListGroup, ListRow } from '../../ui'
import { AccountForm } from './AccountForm'
import { ManageHeader } from './Header'
import { ACCOUNT_TYPE_ICONS, ACCOUNT_TYPE_LABELS } from './palette'
import { SortableList } from './SortableList'
import { Row } from './Row'

type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null

function AccountIcon({ account }: { account: Account }) {
  return (
    <CategoryIcon
      icon={account.icon ?? ACCOUNT_TYPE_ICONS[account.type]}
      color={account.color}
    />
  )
}

/** 畫面 9：帳戶管理 */
export function AccountsPage() {
  const accounts = useAccounts({ includeArchived: true })
  const balances = useAccountBalances()
  const [editing, setEditing] = useState<Editing>(null)

  const active = accounts?.filter((a) => !a.archived) ?? []
  const archived = accounts?.filter((a) => a.archived) ?? []
  const editingAccount =
    editing?.kind === 'edit'
      ? accounts?.find((a) => a.id === editing.id)
      : undefined
  // 淨資產只加總基準幣別（MVP 皆為 TWD）的帳戶
  const total = balances
    ? active
        .filter((a) => a.currency === 'TWD')
        .reduce((sum, a) => sum + (balances[a.id] ?? 0), 0)
    : undefined

  return (
    <div className="pb-8">
      <ManageHeader
        title="帳戶"
        addLabel="新增帳戶"
        onAdd={() => setEditing({ kind: 'new' })}
      />

      {accounts === undefined ? null : (
        <div className="space-y-6">
          <ListGroup>
            <ListRow
              title="淨資產"
              trailing={
                total === undefined ? '—' : <Amount value={total} size="md" />
              }
            />
          </ListGroup>

          <section className="mx-4">
            <SortableList
              label="帳戶"
              items={active}
              getName={(a) => a.name}
              onReorder={reorderAccounts}
              renderItem={(account) => (
                <Row
                  leading={<AccountIcon account={account} />}
                  title={account.name}
                  subtitle={
                    account.name === ACCOUNT_TYPE_LABELS[account.type]
                      ? undefined
                      : ACCOUNT_TYPE_LABELS[account.type]
                  }
                  trailing={
                    balances?.[account.id] === undefined ? (
                      '—'
                    ) : (
                      <Amount
                        value={balances[account.id]}
                        currency={account.currency}
                      />
                    )
                  }
                  onClick={() => setEditing({ kind: 'edit', id: account.id })}
                />
              )}
            />
            <p className="mt-1.5 px-4 text-footnote text-muted">
              按住右側 ☰ 拖曳調整順序，記帳時的帳戶選單會照這個順序。
            </p>
          </section>

          {archived.length > 0 && (
            <ListGroup
              header={`已封存（${archived.length}）`}
              footer="已封存的帳戶不會出現在記帳選單，舊交易照常顯示。"
            >
              {archived.map((account) => (
                <ListRow
                  key={account.id}
                  leading={<AccountIcon account={account} />}
                  title={account.name}
                  subtitle={
                    balances?.[account.id] === undefined ? undefined : (
                      <Amount
                        value={balances[account.id]}
                        currency={account.currency}
                        size="sm"
                      />
                    )
                  }
                  trailing={
                    <Button
                      variant="plain"
                      onClick={() => void unarchiveAccount(account.id)}
                      aria-label={`取消封存「${account.name}」`}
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

      {editing && (editing.kind === 'new' || editingAccount) && (
        <AccountForm
          key={editing.kind === 'edit' ? editing.id : 'new'}
          account={editingAccount}
          canArchive={active.length > 1}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
