import { Link } from 'react-router'

/*
 * 四個分頁的空殼。之後由各功能任務（T4–T7）以 src/features/* 的頁面元件取代。
 */

function Placeholder({ title, owner }: { title: string; owner: string }) {
  return (
    <section className="p-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        此頁面尚在開發中（{owner}）。
      </p>
    </section>
  )
}

export function TransactionsPage() {
  return <Placeholder title="明細" owner="T4" />
}

export function SettingsPage() {
  return (
    <section className="p-4">
      <h1 className="text-2xl font-bold">設定</h1>
      <ul className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
        <li>
          <Link
            to="/settings/budget"
            className="flex min-h-11 items-center px-4 py-3"
          >
            每月預算
          </Link>
        </li>
        <li>
          <Link to="/install" className="flex min-h-11 items-center px-4 py-3">
            安裝教學
          </Link>
        </li>
        <li className="flex min-h-11 items-center justify-between px-4 py-3">
          <span>版本</span>
          <span className="text-gray-500 dark:text-gray-400">
            {__APP_VERSION__}
          </span>
        </li>
      </ul>
    </section>
  )
}
