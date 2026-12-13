import { useMemo } from 'react'
import { useAccounts, useCategoryMap, type Account, type Id } from '../../data'

/** 分類與帳戶（含封存）依 id 對照；載入中為 undefined */
export function useLookups() {
  const categories = useCategoryMap()
  const accountList = useAccounts({ includeArchived: true })
  const accounts = useMemo(
    () =>
      accountList && new Map<Id, Account>(accountList.map((a) => [a.id, a])),
    [accountList],
  )
  if (!categories || !accounts) return undefined
  return { categories, accounts }
}
