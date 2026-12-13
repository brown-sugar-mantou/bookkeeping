import { lazy, Suspense, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import { AccountsPage, CategoriesPage } from '../features/manage'
import { InstallGuide } from './InstallGuide'
import { Layout } from './Layout'
import { TransactionsPage } from '../features/transactions'
import { HomePage, ReportsPage, SettingsPage } from './placeholders'
import { dismissInstallGuide, shouldShowInstallGuide } from './standalone'

// 元件展示頁只在開發模式載入，正式版不會打包進去
const Showcase = import.meta.env.DEV
  ? lazy(() => import('../ui/Showcase').then((m) => ({ default: m.Showcase })))
  : null

export function App() {
  const [showGuide, setShowGuide] = useState(() => shouldShowInstallGuide())

  if (showGuide && !(Showcase && window.location.hash === '#/ui')) {
    return (
      <InstallGuide
        onContinue={() => {
          dismissInstallGuide()
          setShowGuide(false)
        }}
      />
    )
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/accounts" element={<AccountsPage />} />
          <Route path="settings/categories" element={<CategoriesPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
        <Route path="install" element={<InstallGuide />} />
        {Showcase && (
          <Route
            path="ui"
            element={
              <Suspense fallback={null}>
                <Showcase />
              </Suspense>
            }
          />
        )}
      </Routes>
    </HashRouter>
  )
}
