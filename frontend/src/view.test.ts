import { describe, expect, it } from 'vitest'
import type { TrainingDay, WorkoutType } from './api'
import { buildView, formatDuration, formatKm } from './view'

const day = (date: string, type: WorkoutType, distanceMeters = 0, sessions = 1, durationSeconds = 1800): TrainingDay => ({
  date, type, sessions, durationSeconds, distanceMeters,
})

const DAYS = [
  day('2026-04-30', 'STRENGTH'),
  day('2026-05-10', 'STRENGTH', 0, 4, 2880),
  day('2026-05-12', 'STRENGTH', 0, 1, 1200),
  day('2026-05-12', 'RUN', 5040),
  day('2026-05-12', 'SWIM', 1000),
  day('2026-05-14', 'BIKE', 30000),
  day('2026-05-15', 'OTHER', 9999),
]

const markedDates = (view: ReturnType<typeof buildView>) => view.days.filter((d) => d.marks.length > 0).map((d) => d.date)

describe('buildView', () => {
  it('健身算天數，不是次數，也不含其他月份', () => {
    const view = buildView(DAYS, 'gym', 'month', '2026-05-01')
    expect(view).toMatchObject({ headline: '2', label: 'days in the gym', details: ['5 workouts', '1h 8m'] })
    expect(markedDates(view)).toEqual(['2026-05-10', '2026-05-12'])
    expect(view.summary).toBe('2026 年 5 月去健身房 2 天，共 5 次、1h 8m。日期：5/10、5/12')
  })

  it('只有一天或一次時用單數', () => {
    expect(buildView(DAYS, 'gym', 'month', '2026-04-01')).toMatchObject({ label: 'day in the gym', details: ['1 workout', '30m'] })
    expect(buildView(DAYS, 'run', 'month', '2026-05-01').details[0]).toBe('1 run')
  })

  it('三鐵加總游泳、騎車、跑步，同一天可以有多個記號', () => {
    const view = buildView(DAYS, 'tri', 'month', '2026-05-01')
    expect(view).toMatchObject({ headline: '36.0', label: 'km', details: ['3 workouts', '1h 30m'] })
    expect(view.days[11].marks).toEqual(['swim', 'run'])
  })

  it('週檢視每天寫出數字，沒運動的那天留空', () => {
    const view = buildView(DAYS, 'tri', 'week', '2026-05-11')
    expect(view.days.map((d) => d.text)).toEqual(['', '6.0 km', '', '30.0 km', '', '', ''])
    expect(buildView(DAYS, 'gym', 'week', '2026-05-11').days[1].text).toBe('20m')
  })

  it('年檢視說明各月的運動天數', () => {
    expect(buildView(DAYS, 'gym', 'year', '2026-01-01').summary).toBe('2026 年去健身房 3 天，共 6 次、1h 38m。各月天數：4 月 1 天、5 月 2 天')
  })

  it('整年都沒有紀錄時是 0', () => {
    expect(buildView(DAYS, 'run', 'year', '2025-01-01')).toMatchObject({ title: '2025', headline: '0.0', details: ['0 runs', '0m'] })
  })
})

it.each([
  [0, '0m'],
  [2700, '45m'],
  [7199, '2h'],
  [26400, '7h 20m'],
])('%i 秒寫成 %s', (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text)
})

it.each([
  [18640, '18.6'],
  [999_960, '1,000'],
  [1_000_450, '1,000'],
  [1_000_500, '1,001'],
  [2_140_400, '2,140'],
])('%i 公尺寫成 %s 公里', (meters, text) => {
  expect(formatKm(meters)).toBe(text)
})
