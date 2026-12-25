import { dayCells, daysInGym, monthName, monthOf, type Month } from '../month'
import handwriting from './handwriting.json'

type Point = [number, number]
type Stroke = Point[]

export type Tone = 'color' | 'white' | 'black'

export const STICKER = { width: 1080, height: 1440 }

/** 有背景的版本，貼圖上下多留的空白。 */
const BACKDROP_PADDING = 86

/** 預覽和「下載含背景」共用的底色。 */
export const BACKDROPS: Record<Tone, string> = { color: '#2b2e36', white: '#2b2e36', black: '#efe6da' }

/** 排版用 360×480 的座標，輸出時放大 3 倍。 */
const SCALE = 3
const CENTER = 180
const GLYPHS = handwriting as unknown as Record<string, Stroke[]>
const DIGIT_COLORS = ['#ffd166', '#6fb7ff', '#c79bff', '#ff6b5e', '#5ee0c0']
const GYM_COLOR = '#ffd166'
const WHITE = '#ffffff'
const BLACK = '#1d1917'

/** 固定種子的亂數：點點看起來像手畫，但每次畫出來都一樣。 */
function createRandom(seed: number) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

/** 把手寫的小抖動稍微修順。 */
function smooth(stroke: Stroke): Stroke {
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

/** 用平滑曲線通過每個點。 */
function trace(c: CanvasRenderingContext2D, p: Stroke) {
  c.beginPath()
  c.moveTo(...p[0])
  if (p.length === 1) c.lineTo(p[0][0] + 0.1, p[0][1])
  for (let i = 0; i < p.length - 1; i++) {
    const before = p[Math.max(i - 1, 0)]
    const from = p[i]
    const to = p[i + 1]
    const after = p[Math.min(i + 2, p.length - 1)]
    c.bezierCurveTo(
      from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6,
      ...to,
    )
  }
}

function drawStroke(c: CanvasRenderingContext2D, stroke: Stroke, color: string, width: number) {
  trace(c, stroke)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

/** 手寫小字，水平置中；baseline 是字的底線。 */
function drawText(c: CanvasRenderingContext2D, text: string, x: number, baseline: number, size: number, color: string) {
  const unit = size * 0.62
  const gap = 0.24
  let width = 0
  const letters = [...text].map((char) => {
    if (char === ' ') {
      width += 0.38
      return { strokes: [], offset: 0 }
    }
    const strokes = GLYPHS[char].map(smooth)
    const xs = strokes.flat().map((p) => p[0])
    const left = Math.min(...xs)
    const offset = width - left
    width += Math.max(...xs) - left + gap
    return { strokes, offset }
  })
  const start = x - ((width - gap) * unit) / 2
  for (const { strokes, offset } of letters) {
    for (const stroke of strokes) {
      const placed = stroke.map(([a, b]): Point => [start + (a + offset) * unit, baseline + (b - 1.1) * unit])
      drawStroke(c, placed, color, size * 0.095)
    }
  }
}

/** 大數字，每個數字一個顏色。 */
function drawNumber(c: CanvasRenderingContext2D, text: string, top: number, height: number, colors: string[]) {
  const unit = height / 1.5
  const advance = 1.14
  const start = CENTER - (text.length * advance * unit) / 2
  ;[...text].forEach((digit, i) => {
    for (const stroke of GLYPHS[digit]) {
      const placed = smooth(stroke).map(([a, b]): Point => [start + (i * advance + a) * unit, top + b * unit])
      drawStroke(c, placed, colors[i % colors.length], unit * 0.17)
    }
  })
}

function drawDot(c: CanvasRenderingContext2D, random: () => number, x: number, y: number, r: number, color: string, alpha: number) {
  const wobble = () => r * (0.85 + random() * 0.3)
  const points = Array.from({ length: 9 }, (_, i): Point => {
    const angle = (i / 8) * Math.PI * 2
    return [x + Math.cos(angle) * wobble(), y + Math.sin(angle) * wobble()]
  })
  points[8] = points[0]
  trace(c, points)
  c.globalAlpha = alpha
  c.fillStyle = color
  c.fill()
  c.globalAlpha = 1
}

/** 在透明底上畫「月・健身」貼圖。 */
export function drawMonthSticker(canvas: HTMLCanvasElement, month: Month, gymDays: string[], tone: Tone) {
  canvas.width = STICKER.width
  canvas.height = STICKER.height
  const layer = document.createElement('canvas')
  layer.width = STICKER.width
  layer.height = STICKER.height
  const c = layer.getContext('2d')!
  c.scale(SCALE, SCALE)
  c.lineCap = c.lineJoin = 'round'

  const ink = tone === 'black' ? BLACK : WHITE
  const trained = new Set(gymDays.filter((date) => monthOf(date) === month))
  const random = createRandom(4242)

  drawText(c, monthName(month), CENTER, 42, 28, ink)
  drawNumber(c, String(trained.size), 62, 90, tone === 'color' ? DIGIT_COLORS : [ink])
  drawText(c, daysInGym(trained.size), CENTER, 190, 24, ink)
  ;[...'MTWTFSS'].forEach((day, i) => drawText(c, day, 54 + i * 42, 228, 18, ink))
  for (const { date, column, row } of dayCells(month)) {
    const [x, y] = [54 + column * 42, 254 + row * 42]
    if (trained.has(date)) drawDot(c, random, x, y, 8.5, tone === 'color' ? GYM_COLOR : ink, 1)
    else drawDot(c, random, x, y, 8.5, ink, 0.38)
  }

  // 先畫好再整張加陰影，筆畫重疊的地方才不會有陰影線
  const out = canvas.getContext('2d')!
  if (tone !== 'black') {
    out.shadowColor = '#0007'
    out.shadowBlur = 9
    out.shadowOffsetY = 3
  }
  out.drawImage(layer, 0, 0)
}

/** 替貼圖加上底色，回傳新的圖，原本的貼圖維持透明。 */
export function addBackdrop(sticker: HTMLCanvasElement, tone: Tone) {
  const canvas = document.createElement('canvas')
  canvas.width = STICKER.width
  canvas.height = STICKER.height + BACKDROP_PADDING * 2
  const c = canvas.getContext('2d')!
  c.fillStyle = BACKDROPS[tone]
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(sticker, 0, BACKDROP_PADDING)
  return canvas
}
