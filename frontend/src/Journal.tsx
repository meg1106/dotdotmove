import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { TrainingDay } from './api'
import { Icon } from './Icon'
import { periodLabel, periodName, shift, startOf, type Period } from './period'
import { ShareSticker } from './ShareSticker'
import { drawSticker } from './sticker/drawSticker'
import { HandText } from './sticker/HandText'
import { Logo } from './sticker/Logo'
import { buildView, ofSport, SPORTS, type Sport } from './view'

/** 由小到大 */
const PERIODS: Record<Period, string> = { week: '週', month: '月', year: '年' }
const SIZES = Object.keys(PERIODS)

/** 主畫面：整頁就是這段時間的運動紀錄。 */
export function Journal({ days, today }: { days: TrainingDay[]; today: string }) {
  // 一開始顯示有紀錄的運動，停在最近一次的那個月
  const [sport, setSport] = useState<Sport>(
    () => (Object.keys(SPORTS) as Sport[]).find((key) => ofSport(days, key).length > 0) ?? 'gym',
  )
  const [period, setPeriod] = useState<Period>('month')
  // 記住正在看哪一天，跨月、跨年的週切回去時才不會跑到別的月份
  const [anchor, setAnchor] = useState(() => (ofSport(days, sport).at(-1) ?? days[days.length - 1]).date)
  const start = startOf(anchor, period)
  const [sharing, setSharing] = useState(false)
  const returned = useRef(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  const view = useMemo(() => buildView(days, sport, period, start), [days, sport, period, start])

  // 在畫面更新前就畫好，切換時不會閃一下空白
  useLayoutEffect(() => {
    if (!sharing) drawSticker(canvas.current!, view, 'color', true)
  }, [view, sharing])

  if (sharing) {
    const close = () => {
      returned.current = true
      setSharing(false)
    }
    return <ShareSticker view={view} onClose={close} />
  }

  const changePeriod = (next: Period) => {
    // 從大範圍切到小範圍時，停在最近有運動的那一段
    const latest = view.days.findLast((day) => day.marks.length > 0)
    if (latest && SIZES.indexOf(next) < SIZES.indexOf(period)) setAnchor(latest.date)
    setPeriod(next)
  }

  const lastDay = days[days.length - 1].date
  const first = startOf(days[0].date, period)
  const last = startOf(today > lastDay ? today : lastDay, period)

  return (
    <main className="screen">
      <header>
        <h1><Logo size={26} /></h1>
        <button type="button" aria-label="分享" autoFocus={returned.current} onClick={() => setSharing(true)}>
          <Icon name="share" />
        </button>
      </header>
      <canvas ref={canvas} role="img" aria-label={view.summary} />
      <nav aria-label="切換時間">
        <button type="button" aria-label={`上一${PERIODS[period]}`} disabled={start <= first} onClick={() => setAnchor(shift(start, period, -1))}>‹</button>
        <h2 aria-label={periodName(start, period)} aria-live="polite"><HandText size={22}>{periodLabel(start, period)}</HandText></h2>
        <button type="button" aria-label={`下一${PERIODS[period]}`} disabled={start >= last} onClick={() => setAnchor(shift(start, period, 1))}>›</button>
      </nav>
      <div className="switches">
        <div role="group" aria-label="運動">
          {(Object.keys(SPORTS) as Sport[]).map((key) => (
            <button key={key} type="button" aria-label={`${SPORTS[key].name} ${key}`} aria-pressed={sport === key} onClick={() => setSport(key)}>
              <HandText size={20}>{key}</HandText>
            </button>
          ))}
        </div>
        <div role="group" aria-label="範圍">
          {(Object.keys(PERIODS) as Period[]).map((key) => (
            <button key={key} type="button" aria-label={`${PERIODS[key]} ${key}`} aria-pressed={period === key} onClick={() => changePeriod(key)}>
              <HandText size={20}>{key[0]}</HandText>
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
