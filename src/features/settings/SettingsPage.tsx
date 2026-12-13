import { ListGroup, ListRow, PageHeader } from '../../ui'

/** 設定首頁（畫面 8）：各子頁入口、版本 */
export function SettingsPage() {
  return (
    <section className="space-y-8 pb-8">
      <PageHeader title="設定" />
      <ListGroup header="資料">
        <ListRow title="帳戶管理" to="/settings/accounts" />
        <ListRow title="分類管理" to="/settings/categories" />
        <ListRow title="每月預算" to="/settings/budget" />
      </ListGroup>
      <ListGroup
        header="資料安全"
        footer="資料只存在這支手機。請定期備份到 iCloud 雲端硬碟。"
      >
        <ListRow title="備份與匯出" to="/settings/backup" />
        <ListRow title="PIN 碼鎖定" to="/settings/security" />
      </ListGroup>
      <ListGroup header="偏好">
        <ListRow
          title="一般"
          subtitle="週起始日、備份提醒"
          to="/settings/general"
        />
      </ListGroup>
      <ListGroup header="關於">
        <ListRow title="安裝教學" to="/install" />
        <ListRow title="版本" trailing={__APP_VERSION__} />
      </ListGroup>
    </section>
  )
}
