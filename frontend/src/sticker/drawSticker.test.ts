import { expect, it } from 'vitest'
import { dayStyle } from './drawSticker'

it.each([
  [[], 'month', 'color', 'empty'],
  [['run'], 'year', 'color', 'single'],
  [['swim', 'bike'], 'week', 'color', 'blend'],
  [['swim', 'bike', 'run'], 'month', 'color', 'blend'],
  [['swim', 'bike'], 'year', 'color', 'star'],
  // 黑白沒有顏色可以暈染
  [['swim', 'bike'], 'month', 'white', 'star'],
  [['swim', 'bike'], 'week', 'black', 'star'],
] as const)('%j 在 %s、%s 時畫成 %s', (marks, period, tone, style) => {
  expect(dayStyle([...marks], period, tone)).toBe(style)
})
