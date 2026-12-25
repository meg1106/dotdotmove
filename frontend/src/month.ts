/** 月份一律用 YYYY-MM，日期用 YYYY-MM-DD，都是台灣日期，不再換算時區。 */
export type Month = string

export interface DayCell {
  date: string
  /** 0 是週一 */
  column: number
  row: number
}

const NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const parse = (month: Month) => month.split('-').map(Number) as [number, number]

/** 台灣固定是 UTC+8，直接換算，不靠瀏覽器的語系格式。 */
export const taipeiToday = (now = new Date()) => new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10)

export const monthOf = (date: string): Month => date.slice(0, 7)

export const monthName = (month: Month) => NAMES[parse(month)[1] - 1]

export const monthTitle = (month: Month) => `${parse(month)[0]} 年 ${parse(month)[1]} 月`

export const daysInGym = (count: number) => (count === 1 ? 'day in the gym' : 'days in the gym')

export function dayCells(month: Month): DayCell[] {
  const [year, number] = parse(month)
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return Array.from({ length }, (_, i) => ({
    date: `${month}-${String(i + 1).padStart(2, '0')}`,
    column: (offset + i) % 7,
    row: Math.floor((offset + i) / 7),
  }))
}

/** 從最早有紀錄的月份到 current，由舊到新。 */
export function monthRange(dates: string[], current: Month): Month[] {
  const all = [...dates.map(monthOf), current].sort()
  const last = all[all.length - 1]
  const months = [all[0]]
  while (months[months.length - 1] < last) {
    const [year, number] = parse(months[months.length - 1])
    months.push(number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, '0')}`)
  }
  return months
}

/** 例如 45m、2h、7h 20m */
export function formatDuration(seconds: number) {
  const total = Math.round(seconds / 60)
  const [hours, minutes] = [Math.floor(total / 60), total % 60]
  if (hours === 0) return `${minutes}m`
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
}
