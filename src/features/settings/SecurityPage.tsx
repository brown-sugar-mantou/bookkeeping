import { useState } from 'react'
import { updateSettings, useSettings } from '../../data'
import { ListGroup, ListRow } from '../../ui'
import { resetLockout, setPinFlag } from './lock'
import { hashPin, pinLengthOf, verifyPin } from './pin'
import { PinPad, PinPadLink } from './PinPad'
import { SubPage } from './SubPage'

type Step =
  | { kind: 'idle' }
  | { kind: 'verify'; purpose: 'change' | 'disable' }
  | { kind: 'new' }
  | { kind: 'confirm'; first: string }

/** PIN 碼設定：開啟、更改、關閉 */
export function SecurityPage() {
  const settings = useSettings()
  const [step, setStep] = useState<Step>({ kind: 'idle' })
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (!settings) return <SubPage title="PIN 碼鎖定">{null}</SubPage>

  const hasPin = Boolean(settings.pinHash && settings.pinSalt)

  function go(next: Step) {
    setError(null)
    setNotice(null)
    setStep(next)
  }

  const cancel = (
    <PinPadLink onClick={() => go({ kind: 'idle' })}>取消</PinPadLink>
  )

  if (step.kind === 'verify') {
    return (
      <PinPad
        title="輸入目前的 PIN 碼"
        error={error}
        length={pinLengthOf(settings.pinHash ?? '') ?? undefined}
        footer={cancel}
        onSubmit={async (pin) => {
          const ok = await verifyPin(pin, settings.pinHash!, settings.pinSalt!)
          if (!ok) {
            setError('PIN 不正確')
            return
          }
          if (step.purpose === 'disable') {
            await updateSettings({ pinHash: null, pinSalt: null })
            setPinFlag(false)
            resetLockout()
            go({ kind: 'idle' })
            setNotice('已關閉 PIN 碼')
          } else {
            go({ kind: 'new' })
          }
        }}
      />
    )
  }

  if (step.kind === 'new') {
    return (
      <PinPad
        title="設定新的 PIN 碼"
        message="輸入 4–6 位數字後按「確定」"
        error={error}
        footer={cancel}
        onSubmit={(pin) => go({ kind: 'confirm', first: pin })}
      />
    )
  }

  if (step.kind === 'confirm') {
    return (
      <PinPad
        title="再輸入一次"
        error={error}
        length={step.first.length}
        footer={cancel}
        onSubmit={async (pin) => {
          if (pin !== step.first) {
            go({ kind: 'new' })
            setError('兩次輸入不一樣，請重新設定')
            return
          }
          await updateSettings(await hashPin(pin))
          setPinFlag(true)
          resetLockout()
          go({ kind: 'idle' })
          setNotice('已設定 PIN 碼')
        }}
      />
    )
  }

  return (
    <SubPage title="PIN 碼鎖定">
      {notice && (
        <p role="status" className="mx-4 text-callout text-brand">
          {notice}
        </p>
      )}
      <ListGroup footer="開啟後，打開 app 或離開超過 1 分鐘再回來時需要輸入 PIN。PIN 只防止旁人偷看，不會加密資料；忘記 PIN 只能清除資料後從備份還原。">
        <ListRow title="PIN 碼" trailing={hasPin ? '已開啟' : '未開啟'} />
        {hasPin ? (
          <>
            <ListRow
              title="更改 PIN 碼"
              onClick={() => go({ kind: 'verify', purpose: 'change' })}
            />
            <ListRow
              title="關閉 PIN 碼"
              destructive
              onClick={() => go({ kind: 'verify', purpose: 'disable' })}
            />
          </>
        ) : (
          <ListRow title="開啟 PIN 碼" onClick={() => go({ kind: 'new' })} />
        )}
      </ListGroup>
    </SubPage>
  )
}
