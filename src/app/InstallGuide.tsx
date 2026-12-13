import { useNavigate } from 'react-router'

const STEPS = [
  {
    icon: '🧭',
    text: '用 Safari 開啟這個網址（不要用 LINE 或其他 app 內的瀏覽器）。',
  },
  { icon: '⬆️', text: '點畫面下方的「分享」按鈕（方框加向上箭頭）。' },
  { icon: '➕', text: '往下捲，點「加入主畫面」，再點右上角的「加入」。' },
  {
    icon: '📱',
    text: '之後一律從主畫面的「記帳」圖示開啟，沒有網路也能記帳。',
  },
]

type Props = {
  /** 從 Safari 分頁自動顯示時提供；從設定頁進來則顯示「返回」。 */
  onContinue?: () => void
}

/** 畫面 14：安裝教學。 */
export function InstallGuide({ onContinue }: Props) {
  return (
    <div className="min-h-full bg-white px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <img
        src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
        alt=""
        width={72}
        height={72}
        className="mx-auto rounded-2xl"
      />
      <h1 className="mt-4 text-center text-2xl font-bold">
        把「記帳」加入主畫面
      </h1>
      <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
        加入後會像一般 app 一樣全螢幕開啟，也能離線使用。
      </p>

      <ol className="mt-6 space-y-3">
        {STEPS.map((step, i) => (
          <li
            key={step.text}
            className="flex items-start gap-3 rounded-xl bg-gray-100 p-4 dark:bg-gray-900"
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              {step.icon}
            </span>
            <span>
              <strong className="mr-1">{i + 1}.</strong>
              {step.text}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        <p className="font-semibold">注意</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>
            主畫面 app 與 Safari 分頁的資料是分開的，在 Safari
            分頁記的帳不會出現在主畫面 app 裡。
          </li>
          <li>刪除主畫面圖示會一併刪除資料，刪除前請先備份。</li>
        </ul>
      </div>

      {onContinue ? (
        <button
          type="button"
          onClick={onContinue}
          className="mt-6 min-h-11 w-full rounded-xl text-sm text-gray-500 underline dark:text-gray-400"
        >
          先在瀏覽器裡看看
        </button>
      ) : (
        <BackButton />
      )}
    </div>
  )
}

function BackButton() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => void navigate('/settings')}
      className="mt-6 min-h-11 w-full rounded-xl bg-teal-700 font-medium text-white"
    >
      返回設定
    </button>
  )
}
