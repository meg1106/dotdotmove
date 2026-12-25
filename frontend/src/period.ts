/** 日期一律用 YYYY-MM-DD 的台灣日期，計算時當成 UTC，不受瀏覽器時區影響。 */
export type Period = 'week' | 'month' | 'year'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const toDate = (date: string) => new Date(`${date}T00:00:00Z`)
const toText = (date: Date) => date.toISOString().slice(0, 10)
const parts = (date: string) => date.split('-').map(Number) as [number, number, number]

/** 台灣固定是 UTC+8，直接換算，不靠瀏覽器的語系格式。 */
export const taipeiToday = (now = new Date()) => toText(new Date(now.getTime() + 8 * 3600_000))

export function addDays(date: string, days: number) {
  const result = toDate(date)
  result.setUTCDate(result.getUTCDate() + days)
  return toText(result)
}

/** 0 是週一 */
export const weekday = (date: string) => (toDate(date).getUTCDay() + 6) % 7

/** date 所在那一週（週一開始）、月或年的第一天。 */
export function startOf(date: string, period: Period) {
  if (period === 'week') return addDays(date, -weekday(date))
  return period === 'month' ? `${date.slice(0, 7)}-01` : `${date.slice(0, 4)}-01-01`
}

/** 往前或往後移動幾個週期，start 必須是週期的第一天。 */
export function shift(start: string, period: Period, step: number) {
  if (period === 'week') return addDays(start, step * 7)
  const [year, month] = parts(start)
  return toText(new Date(period === 'month' ? Date.UTC(year, month - 1 + step, 1) : Date.UTC(year + step, 0, 1)))
}

/** 這個週期裡的每一天。 */
export function datesIn(start: string, period: Period) {
  const end = shift(start, period, 1)
  const dates = []
  for (let date = start; date < end; date = addDays(date, 1)) dates.push(date)
  return dates
}

/** 貼圖上的英文標題。 */
export function periodTitle(start: string, period: Period) {
  const [year, month, day] = parts(start)
  if (period === 'year') return String(year)
  if (period === 'month') return MONTHS[month - 1]
  const [, endMonth, endDay] = parts(addDays(start, 6))
  const short = (m: number) => MONTHS[m - 1].slice(0, 3)
  return `${short(month)} ${day} - ${endMonth === month ? '' : `${short(endMonth)} `}${endDay}`
}

/** 切換列上的短標題。 */
export function periodLabel(start: string, period: Period) {
  const [year, month, day] = parts(start)
  return [year, month, day].slice(0, { year: 1, month: 2, week: 3 }[period]).join(' . ')
}

export function periodName(start: string, period: Period) {
  const [year, month, day] = parts(start)
  if (period === 'year') return `${year} 年`
  return period === 'month' ? `${year} 年 ${month} 月` : `${year} 年 ${month} 月 ${day} 日這一週`
}
