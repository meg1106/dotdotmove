import json from './handwriting.json'

export type Point = [number, number]
export type Stroke = Point[]

export const GLYPHS: Record<string, Stroke[]> = {
  ...(json as unknown as Record<string, Stroke[]>),
  '-': [[[0, 0.78], [0.2, 0.75], [0.42, 0.77]]], // 沒有手寫，用一筆短橫線代替
}

/** 筆跡座標裡，英文字母的底線位置。 */
const BASELINE = 1.1
const GAP = 0.24
const SPACE = 0.38
/** 數字寫得比字母高，放進小字時縮成一樣高。 */
const DIGIT_SCALE = 1.1 / 1.5
/** 小字的字級換算成筆跡座標的比例。 */
const UNIT = 0.62
/** 字母間距，乘上字級就是實際距離。 */
export const LETTER_GAP = GAP * UNIT

export const PEN_WIDTH = 0.095

/** 把手寫的小抖動稍微修順。 */
export function smooth(stroke: Stroke): Stroke {
  let points = stroke
  for (let round = 0; round < 2; round++) {
    points = points.map((p, i) => {
      if (i === 0 || i === points.length - 1) return p
      const [a, b] = [points[i - 1], points[i + 1]]
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]
    })
  }
  return points
}

/** 用平滑曲線通過每個點，回傳 SVG 路徑，canvas 也能用。 */
export function toPath(p: Stroke): string {
  let path = `M${p[0].join(' ')}`
  if (p.length === 1) path += `l0.1 0`
  for (let i = 0; i < p.length - 1; i++) {
    const before = p[Math.max(i - 1, 0)]
    const from = p[i]
    const to = p[i + 1]
    const after = p[Math.min(i + 2, p.length - 1)]
    path += `C${[
      from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6,
      ...to,
    ].join(' ')}`
  }
  return path
}

/** 排出一行手寫字：左邊從 0 開始，底線在 y = 0。 */
export function layoutText(text: string, size: number): { width: number; strokes: Stroke[] } {
  const unit = size * UNIT
  const strokes: Stroke[] = []
  let width = 0
  for (const char of text) {
    if (char === ' ') {
      width += SPACE
      continue
    }
    const scale = /[0-9.,]/.test(char) ? DIGIT_SCALE : 1
    const glyph = GLYPHS[char].map((stroke) => smooth(stroke).map(([x, y]): Point => [x * scale, y * scale]))
    const xs = glyph.flat().map((p) => p[0])
    const left = Math.min(...xs)
    for (const stroke of glyph) {
      strokes.push(stroke.map(([x, y]): Point => [(x - left + width) * unit, (y - BASELINE) * unit]))
    }
    width += Math.max(...xs) - left + GAP
  }
  return { width: (width - GAP) * unit, strokes }
}
