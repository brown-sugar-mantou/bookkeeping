import { Fragment } from 'react'
import { Link, NavLink } from 'react-router'
import { entrySearch } from '../features/entry'
import { ChartIcon, GearIcon, HomeIcon, ListIcon, PlusIcon, cx } from '../ui'

const TABS = [
  { to: '/', label: '首頁', Icon: HomeIcon, end: true },
  { to: '/transactions', label: '明細', Icon: ListIcon, end: false },
  { to: '/reports', label: '報表', Icon: ChartIcon, end: false },
  { to: '/settings', label: '設定', Icon: GearIcon, end: false },
] as const

export function TabBar() {
  return (
    <nav
      aria-label="主要分頁"
      className="border-t border-separator bg-surface/90 pb-safe backdrop-blur-xl"
    >
      <ul className="flex px-safe">
        {TABS.map(({ to, label, Icon, end }, index) => (
          <Fragment key={to}>
            {index === 2 && (
              <li className="flex flex-1 items-center justify-center">
                {/* 記一筆：在目前分頁上開啟全域記帳面板 */}
                <Link
                  to={{ search: entrySearch() }}
                  aria-label="記一筆"
                  className="flex size-11 items-center justify-center rounded-full bg-brand text-on-brand shadow-md active:opacity-80"
                >
                  <PlusIcon size={26} />
                </Link>
              </li>
            )}
            <li className="flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cx(
                    'flex min-h-[49px] flex-col items-center justify-center gap-0.5 text-[0.625rem] font-medium',
                    isActive ? 'text-brand' : 'text-muted',
                  )
                }
              >
                <Icon size={24} />
                {label}
              </NavLink>
            </li>
          </Fragment>
        ))}
      </ul>
    </nav>
  )
}
