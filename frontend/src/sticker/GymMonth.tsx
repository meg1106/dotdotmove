import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { TrainingDay } from '../api'
import { formatDuration, monthOf, monthRange, monthTitle } from '../month'
import { drawMonthSticker } from './drawMonthSticker'
import { HandText } from './HandText'
import { ShareSticker } from './ShareSticker'

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0)

/** 主畫面：整頁就是這個月的健身紀錄。 */
export function GymMonth({ days, today }: { days: TrainingDay[]; today: string }) {
  const months = monthRange(days.map((day) => day.date), monthOf(today))
  const [month, setMonth] = useState(monthOf(days[days.length - 1].date))
  const [sharing, setSharing] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  const { data, sessions, duration } = useMemo(() => {
    const trained = days.filter((day) => monthOf(day.date) === month)
    return {
      data: { month, days: trained.map((day) => day.date) },
      sessions: sum(trained.map((day) => day.sessions)),
      duration: formatDuration(sum(trained.map((day) => day.durationSeconds))),
    }
  }, [days, month])

  // 在畫面更新前就畫好，換月份時不會閃一下空白
  useLayoutEffect(() => {
    if (sharing) return
    drawMonthSticker(canvas.current!, data, 'color', [`${sessions} ${sessions === 1 ? 'workout' : 'workouts'}`, duration])
  }, [data, sessions, duration, sharing])

  if (sharing) return <ShareSticker data={data} onClose={() => setSharing(false)} />

  const index = months.indexOf(month)
  const title = monthTitle(month)
  return (
    <main className="screen">
      <header>
        <h1 aria-label="FitHabit"><HandText size={22}>FitHabit</HandText></h1>
        <button type="button" aria-label="分享 share" onClick={() => setSharing(true)}>
          <HandText size={22}>share</HandText>
        </button>
      </header>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${title}去健身房 ${data.days.length} 天，練了 ${sessions} 次，共 ${duration}`}
      />
      <nav aria-label="切換月份">
        <button type="button" aria-label="上個月" disabled={index <= 0} onClick={() => setMonth(months[index - 1])}>‹</button>
        <h2 aria-label={title} aria-live="polite">
          <HandText size={22}>{`${month.slice(0, 4)} . ${Number(month.slice(5))}`}</HandText>
        </h2>
        <button type="button" aria-label="下個月" disabled={index >= months.length - 1} onClick={() => setMonth(months[index + 1])}>›</button>
      </nav>
    </main>
  )
}
