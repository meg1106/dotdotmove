import { describe, expect, it } from 'vitest'
import { dayCells, daysInGym, formatDuration, monthName, monthRange, taipeiToday } from './month'

describe('dayCells', () => {
  it('2026 年 5 月 1 日是週五，放在第一列第 5 欄', () => {
    const cells = dayCells('2026-05')
    expect(cells).toHaveLength(31)
    expect(cells[0]).toEqual({ date: '2026-05-01', column: 4, row: 0 })
    expect(cells[3]).toEqual({ date: '2026-05-04', column: 0, row: 1 })
  })

  it('閏年 2 月有 29 天', () => {
    expect(dayCells('2028-02')).toHaveLength(29)
  })

  it('最多用到 6 列', () => {
    expect(dayCells('2026-08').at(-1)).toEqual({ date: '2026-08-31', column: 0, row: 5 })
  })
})

describe('monthRange', () => {
  it('列出從第一筆到這個月的每個月，沒練的月份也在', () => {
    expect(monthRange(['2025-11-20', '2026-01-22'], '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('沒有紀錄時只有這個月', () => {
    expect(monthRange([], '2026-02')).toEqual(['2026-02'])
  })
})

it('今天以台灣時間為準，跨年也正確', () => {
  expect(taipeiToday(new Date('2026-12-31T15:59:00Z'))).toBe('2026-12-31')
  expect(taipeiToday(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
})

it('月份用英文全名', () => {
  expect(monthName('2026-05')).toBe('May')
})

it('只有一天時用單數', () => {
  expect(daysInGym(1)).toBe('day in the gym')
  expect(daysInGym(0)).toBe('days in the gym')
})

it.each([
  [0, '0m'],
  [2700, '45m'],
  [7199, '2h'],
  [26400, '7h 20m'],
])('%i 秒寫成 %s', (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text)
})
