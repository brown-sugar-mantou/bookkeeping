import { Link } from 'react-router'

/*
 * 設定頁的空殼。之後由 T7 以 src/features/settings 的頁面取代。
 */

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
