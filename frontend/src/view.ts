import type { TrainingDay, WorkoutType } from './api'
import { datesIn, periodName, periodTitle, startOf, type Period } from './period'

export type Sport = 'gym' | 'run' | 'tri'
/** 有自己記號的運動 */
export type Mark = 'gym' | 'run' | 'bike' | 'swim'

export const SPORTS: Record<Sport, { name: string; types: WorkoutType[] }> = {
  gym: { name: '健身', types: ['STRENGTH'] },
  run: { name: '跑步', types: ['RUN'] },
  tri: { name: '三鐵', types: ['SWIM', 'BIKE', 'RUN'] },
}

const MARKS: Partial<Record<WorkoutType, Mark>> = { STRENGTH: 'gym', RUN: 'run', BIKE: 'bike', SWIM: 'swim' }

export interface ViewDay {
  date: string
  marks: Mark[]
  /** 週檢視寫在旁邊的數字，沒運動時是空的 */
  text: string
}

/** 一張圖需要的全部內容，畫圖的程式不用再算資料。 */
export interface View {
  sport: Sport
  period: Period
  start: string
  title: string
  headline: string
  label: string
  details: [string, string]
  days: ViewDay[]
  /** 給報讀軟體的說明 */
  summary: string
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** 例如 45m、2h、7h 20m */
export function formatDuration(seconds: number) {
  const total = Math.round(seconds / 60)
  const [hours, minutes] = [Math.floor(total / 60), total % 60]
  if (hours === 0) return `${minutes}m`
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
}

/** 1000 公里以上不顯示小數。 */
export function formatKm(meters: number) {
  if (meters >= 999_950) return Math.round(meters / 1000).toLocaleString('en-US')
  return (Math.round(meters / 100) / 10).toFixed(1)
}

const sum = (days: TrainingDay[], field: 'sessions' | 'durationSeconds' | 'distanceMeters') =>
  days.reduce((total, day) => total + day[field], 0)

export const ofSport = (days: TrainingDay[], sport: Sport) => days.filter((day) => SPORTS[sport].types.includes(day.type))

/** 一年的日期太多，改說各月有幾天。 */
function describeDates(dates: string[], period: Period) {
  if (period !== 'year') return `日期：${dates.map((date) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`).join('、')}`
  const counts = new Map<number, number>()
  for (const date of dates) {
    const month = Number(date.slice(5, 7))
    counts.set(month, (counts.get(month) ?? 0) + 1)
  }
  return `各月天數：${[...counts].map(([month, count]) => `${month} 月 ${count} 天`).join('、')}`
}

export function buildView(all: TrainingDay[], sport: Sport, period: Period, start: string): View {
  const byDate = new Map<string, TrainingDay[]>()
  const trained = ofSport(all, sport).filter((day) => startOf(day.date, period) === start)
  for (const day of trained) byDate.set(day.date, [...(byDate.get(day.date) ?? []), day])

  const days = datesIn(start, period).map((date): ViewDay => {
    const entries = byDate.get(date) ?? []
    const marks = SPORTS[sport].types.filter((type) => entries.some((day) => day.type === type)).map((type) => MARKS[type]!)
    const amount = sport === 'gym' ? formatDuration(sum(entries, 'durationSeconds')) : `${formatKm(sum(entries, 'distanceMeters'))} km`
    return { date, marks, text: entries.length > 0 ? amount : '' }
  })

  const sessions = sum(trained, 'sessions')
  const duration = formatDuration(sum(trained, 'durationSeconds'))
  const km = formatKm(sum(trained, 'distanceMeters'))
  const { name } = SPORTS[sport]
  const total = sport === 'gym' ? `去健身房 ${byDate.size} 天` : `${name} ${km} 公里`
  const dates = byDate.size === 0 ? '' : `。${describeDates([...byDate.keys()], period)}`

  return {
    sport,
    period,
    start,
    title: periodTitle(start, period),
    headline: sport === 'gym' ? String(byDate.size) : km,
    label: sport === 'gym' ? `${byDate.size === 1 ? 'day' : 'days'} in the gym` : 'km',
    details: [plural(sessions, sport === 'run' ? 'run' : 'workout'), duration],
    days,
    summary: `${periodName(start, period)}${total}，共 ${sessions} 次、${duration}${dates}`,
  }
}
