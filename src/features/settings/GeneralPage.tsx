import { updateSettings, useSettings } from '../../data'
import { ListGroup, SegmentedControl } from '../../ui'
import { SubPage } from './SubPage'

const WEEK_START_OPTIONS = [
  { value: '1', label: '週一' },
  { value: '0', label: '週日' },
] as const

const REMINDER_DAY_OPTIONS = [
  { value: '3', label: '3 天' },
  { value: '7', label: '7 天' },
  { value: '14', label: '14 天' },
  { value: '30', label: '30 天' },
] as const

/** 一般設定：週起始日、備份提醒天數 */
export function GeneralPage() {
  const settings = useSettings()

  return (
    <SubPage title="一般">
      {settings && (
        <>
          <ListGroup header="每週從哪天開始" footer="影響報表的週統計與日曆。">
            <li className="p-2">
              <SegmentedControl
                label="週起始日"
                options={WEEK_START_OPTIONS}
                value={String(settings.weekStartsOn) as '0' | '1'}
                onChange={(v) =>
                  void updateSettings({ weekStartsOn: v === '0' ? 0 : 1 })
                }
              />
            </li>
          </ListGroup>
          <ListGroup
            header="備份提醒"
            footer="超過這麼多天沒有備份，首頁會顯示提醒。"
          >
            <li className="p-2">
              <SegmentedControl
                label="備份提醒天數"
                options={REMINDER_DAY_OPTIONS}
                value={
                  (REMINDER_DAY_OPTIONS.find(
                    (o) => o.value === String(settings.backupReminderDays),
                  )?.value ??
                    '7') as (typeof REMINDER_DAY_OPTIONS)[number]['value']
                }
                onChange={(v) =>
                  void updateSettings({ backupReminderDays: Number(v) })
                }
              />
            </li>
          </ListGroup>
        </>
      )}
    </SubPage>
  )
}
