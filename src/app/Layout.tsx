import { Outlet } from 'react-router'
import { TabBar } from './TabBar'
import { UpdatePrompt } from './UpdatePrompt'

/** 全域外框：內容區 + 底部分頁列 + 更新提示，並避開瀏海與底部橫條。 */
export function Layout() {
  return (
    <div className="flex h-full flex-col bg-bg text-fg">
      <main className="flex-1 overflow-y-auto pt-safe px-safe">
        <Outlet />
      </main>
      <UpdatePrompt />
      <TabBar />
    </div>
  )
}
