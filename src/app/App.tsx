import { useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import { InstallGuide } from './InstallGuide'
import { Layout } from './Layout'
import {
  HomePage,
  ReportsPage,
  SettingsPage,
  TransactionsPage,
} from './placeholders'
import { dismissInstallGuide, shouldShowInstallGuide } from './standalone'

export function App() {
  const [showGuide, setShowGuide] = useState(() => shouldShowInstallGuide())

  if (showGuide) {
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
          <Route path="*" element={<HomePage />} />
        </Route>
        <Route path="install" element={<InstallGuide />} />
      </Routes>
    </HashRouter>
  )
}
