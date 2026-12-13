import { NavLink } from 'react-router'

const TABS = [
  { to: '/', label: '首頁', icon: '🏠', end: true },
  { to: '/transactions', label: '明細', icon: '📋', end: false },
  { to: '/reports', label: '報表', icon: '📊', end: false },
  { to: '/settings', label: '設定', icon: '⚙️', end: false },
] as const

export function TabBar() {
  return (
    <nav
      aria-label="主要分頁"
      className="border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-gray-800 dark:bg-gray-900/95"
    >
      <ul className="flex">
        {TABS.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex min-h-[49px] flex-col items-center justify-center gap-0.5 text-xs ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-gray-500 dark:text-gray-400'
                }`
              }
            >
              <span aria-hidden="true" className="text-xl leading-none">
                {tab.icon}
              </span>
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
