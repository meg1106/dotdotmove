import { describe, expect, it } from 'vitest'
import { datesIn, periodLabel, periodTitle, shift, startOf, taipeiToday, weekday } from './period'

it('今天以台灣時間為準，跨年也正確', () => {
  expect(taipeiToday(new Date('2026-12-31T15:59:00Z'))).toBe('2026-12-31')
  expect(taipeiToday(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
})

it('一週從週一開始', () => {
  expect(weekday('2026-05-11')).toBe(0)
  expect(startOf('2026-05-10', 'week')).toBe('2026-05-04')
  expect(startOf('2027-01-01', 'week')).toBe('2026-12-28')
})

it('往前往後可以跨年', () => {
  expect(shift('2026-01-01', 'month', -1)).toBe('2025-12-01')
  expect(shift('2026-12-28', 'week', 1)).toBe('2027-01-04')
  expect(shift('2026-01-01', 'year', 1)).toBe('2027-01-01')
})

it('列出週期裡的每一天', () => {
  expect(datesIn('2026-05-04', 'week')).toHaveLength(7)
  expect(datesIn('2028-02-01', 'month').at(-1)).toBe('2028-02-29')
  expect(datesIn('2028-01-01', 'year')).toHaveLength(366)
})

describe('標題', () => {
  it.each([
    ['2026-05-18', 'week', 'May 18 - 24', '2026 . 5 . 18'],
    ['2026-04-27', 'week', 'Apr 27 - May 3', '2026 . 4 . 27'],
    ['2026-05-01', 'month', 'May', '2026 . 5'],
    ['2026-01-01', 'year', '2026', '2026'],
  ] as const)('%s 的 %s', (start, period, title, label) => {
    expect(periodTitle(start, period)).toBe(title)
    expect(periodLabel(start, period)).toBe(label)
  })
})
