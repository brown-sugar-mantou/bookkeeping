import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import type { MonthlyTotal, MonthString } from '../../data'
import { shortMonth } from './month'

export interface PieDatum {
  name: string
  value: number
  fill: string
}

/** 分類圓餅圖（甜甜圈）；中間顯示總額 */
export function CategoryPie({
  data,
  centerLabel,
  centerValue,
}: {
  data: PieDatum[]
  centerLabel: string
  centerValue: string
}) {
  return (
    <div className="relative mx-auto size-52">
      <PieChart width={208} height={208}>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={64}
          outerRadius={100}
          paddingAngle={data.length > 1 ? 1 : 0}
          stroke="none"
          isAnimationActive={false}
        />
      </PieChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-footnote text-muted">{centerLabel}</span>
        <span className="tabular text-headline text-fg">{centerValue}</span>
      </div>
    </div>
  )
}

const compact = new Intl.NumberFormat('zh-TW', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** 近 6 個月收支長條圖；點長條可切換到該月 */
export function TrendChart({
  data,
  selected,
  onSelect,
}: {
  data: MonthlyTotal[]
  selected: MonthString
  onSelect: (month: MonthString) => void
}) {
  return (
    <div className="h-52 w-full">
      <div
        aria-hidden="true"
        className="mb-1 flex justify-end gap-3 text-caption text-muted"
      >
        {(['income', 'expense'] as const).map((key) => (
          <span key={key} className="flex items-center gap-1">
            <span
              className="size-2 rounded-sm"
              style={{ background: `var(--ui-${key})` }}
            />
            {key === 'income' ? '收入' : '支出'}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height="90%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          barGap={2}
        >
          <CartesianGrid vertical={false} stroke="var(--ui-separator)" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) =>
              m === selected ? `●${shortMonth(m)}` : shortMonth(m)
            }
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--ui-muted)', fontSize: 12 }}
          />
          <YAxis
            width={44}
            tickFormatter={(v: number) => compact.format(v)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--ui-muted)', fontSize: 12 }}
          />
          {(['income', 'expense'] as const).map((key) => (
            <Bar
              key={key}
              dataKey={key}
              name={key === 'income' ? '收入' : '支出'}
              fill={`var(--ui-${key})`}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
              cursor="pointer"
              onClick={(_, index) => {
                const m = data[index]?.month
                if (m) onSelect(m)
              }}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
