import { Outlet } from 'react-router'
import { TabBar } from './TabBar'
import { UpdatePrompt } from './UpdatePrompt'

/** 全域外框：內容區 + 底部分頁列 + 更新提示，並避開瀏海與底部橫條。 */
export function Layout() {
  return (
    <div className="flex h-full flex-col bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <main className="flex-1 overflow-y-auto pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
        <Outlet />
      </main>
      <UpdatePrompt />
      <TabBar />
    </div>
  )
}
