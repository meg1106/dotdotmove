import { dayCells, daysInGym, monthName, type Month } from '../month'
import { GLYPHS, layoutText, PEN_WIDTH, smooth, toPath, type Point, type Stroke } from './handwriting'

export type Tone = 'color' | 'white' | 'black'

export interface MonthData {
  month: Month
  /** 這個月去健身房的日期 */
  days: string[]
}

/** 排版用 360×480 的座標，輸出時放大 3 倍。 */
const WIDTH = 360
const HEIGHT = 480
const SCALE = 3
const CENTER = WIDTH / 2
/** 有小數據時，月曆往下移的距離。 */
const DETAILS_HEIGHT = 40
/** 下載的圖片，貼圖上下多留的空白。 */
const BACKDROP_PADDING = 86

const DIGIT_COLORS = ['#ffd166', '#6fb7ff', '#c79bff', '#ff6b5e', '#5ee0c0']
const GYM_COLOR = '#ffd166'

export const INKS: Record<Tone, string> = { color: '#ffffff', white: '#ffffff', black: '#1d1917' }

/** 畫面和下載圖片共用的底色。 */
export const BACKDROPS: Record<Tone, string> = { color: '#2b2e36', white: '#2b2e36', black: '#efe6da' }

/** 固定種子的亂數：點點看起來像手畫，但每次畫出來都一樣。 */
function createRandom(seed: number) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

function drawStroke(c: CanvasRenderingContext2D, stroke: Stroke, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(new Path2D(toPath(stroke)))
}

/** 手寫小字，水平置中；baseline 是字的底線。 */
function drawText(c: CanvasRenderingContext2D, text: string, x: number, baseline: number, size: number, color: string) {
  const { width, strokes } = layoutText(text, size)
  for (const stroke of strokes) {
    const placed = stroke.map(([a, b]): Point => [x - width / 2 + a, baseline + b])
    drawStroke(c, placed, color, size * PEN_WIDTH)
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

function drawDot(c: CanvasRenderingContext2D, random: () => number, x: number, y: number, color: string, alpha: number) {
  const wobble = () => 8.5 * (0.85 + random() * 0.3)
  const points = Array.from({ length: 9 }, (_, i): Point => {
    const angle = (i / 8) * Math.PI * 2
    return [x + Math.cos(angle) * wobble(), y + Math.sin(angle) * wobble()]
  })
  points[8] = points[0]
  c.globalAlpha = alpha
  c.fillStyle = color
  c.fill(new Path2D(toPath(points)))
  c.globalAlpha = 1
}

/**
 * 在透明底上畫「月・健身」。
 *
 * @param details 大數字下面的兩個小數據，只有網頁主畫面會放，分享的貼圖沒有
 */
export function drawMonthSticker(canvas: HTMLCanvasElement, { month, days }: MonthData, tone: Tone, details?: [string, string]) {
  const shift = details ? DETAILS_HEIGHT : 0
  canvas.width = WIDTH * SCALE
  canvas.height = (HEIGHT + shift) * SCALE
  const layer = document.createElement('canvas')
  layer.width = canvas.width
  layer.height = canvas.height
  const c = layer.getContext('2d')!
  c.scale(SCALE, SCALE)
  c.lineCap = c.lineJoin = 'round'

  const ink = INKS[tone]
  const trained = new Set(days)
  const random = createRandom(4242)

  drawText(c, monthName(month), CENTER, 42, 28, ink)
  drawNumber(c, String(trained.size), 62, 90, tone === 'color' ? DIGIT_COLORS : [ink])
  drawText(c, daysInGym(trained.size), CENTER, 190, 24, ink)
  details?.forEach((text, i) => drawText(c, text, CENTER + (i === 0 ? -66 : 66), 224, 18, ink))
  ;[...'MTWTFSS'].forEach((day, i) => drawText(c, day, 54 + i * 42, 228 + shift, 18, ink))
  for (const { date, column, row } of dayCells(month)) {
    const [x, y] = [54 + column * 42, 254 + shift + row * 42]
    if (trained.has(date)) drawDot(c, random, x, y, tone === 'color' ? GYM_COLOR : ink, 1)
    else drawDot(c, random, x, y, ink, 0.38)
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
  canvas.width = sticker.width
  canvas.height = sticker.height + BACKDROP_PADDING * 2
  const c = canvas.getContext('2d')!
  c.fillStyle = BACKDROPS[tone]
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(sticker, 0, BACKDROP_PADDING)
  return canvas
}
