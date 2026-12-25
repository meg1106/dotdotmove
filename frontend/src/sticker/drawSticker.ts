import { weekday } from '../period'
import type { Mark, View } from '../view'
import { GLYPHS, layoutText, PEN_WIDTH, smooth, toPath, type Point, type Stroke } from './handwriting'

export type Tone = 'color' | 'white' | 'black'

/** 排版用寬 360 的座標，輸出時放大 3 倍。 */
const WIDTH = 360
const MIN_HEIGHT = 480
const SCALE = 3
const CENTER = WIDTH / 2
/** 有小數據時，下半部往下移的距離。 */
const DETAILS_HEIGHT = 40
/** 下載的圖片，貼圖上下多留的空白。 */
const BACKDROP_PADDING = 86
const YEAR_COLUMNS = 22

const DIGIT_COLORS = ['#ffd166', '#6fb7ff', '#c79bff', '#ff6b5e', '#5ee0c0']
const MARK_COLORS: Record<Mark, string> = { gym: '#ffd166', run: '#ff6b5e', bike: '#5ee0c0', swim: '#6fb7ff' }

export const INKS: Record<Tone, string> = { color: '#ffffff', white: '#ffffff', black: '#1d1917' }

/** 畫面和下載圖片共用的底色。 */
export const BACKDROPS: Record<Tone, string> = { color: '#2b2e36', white: '#2b2e36', black: '#efe6da' }

/** 固定種子的亂數：看起來像手畫，但每次畫出來都一樣。 */
function createRandom(seed: number) {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

class Pen {
  private readonly random = createRandom(4242)

  constructor(
    private readonly c: CanvasRenderingContext2D,
    private readonly tone: Tone,
  ) {}

  private get ink() {
    return INKS[this.tone]
  }

  private stroke(stroke: Stroke, color: string, width: number) {
    this.c.strokeStyle = color
    this.c.lineWidth = width
    this.c.stroke(new Path2D(toPath(stroke)))
  }

  /** baseline 是字的底線。 */
  text(text: string, x: number, baseline: number, size: number, align: 'left' | 'center' = 'center') {
    const { width, strokes } = layoutText(text, size)
    const left = align === 'left' ? x : x - width / 2
    for (const stroke of strokes) {
      this.stroke(stroke.map(([a, b]): Point => [left + a, baseline + b]), this.ink, size * PEN_WIDTH)
    }
    return width
  }

  /** 兩個小數據並排，整組置中。 */
  details([first, second]: [string, string], baseline: number) {
    const [size, gap] = [18, 30]
    const widths = [first, second].map((text) => layoutText(text, size).width)
    const left = CENTER - (widths[0] + gap + widths[1]) / 2
    this.text(first, left, baseline, size, 'left')
    this.text(second, left + widths[0] + gap, baseline, size, 'left')
  }

  /** 大數字，每個字一個顏色；太長時整組縮小。 */
  number(text: string, top: number, height: number) {
    const advances = [...text].map((char) => ('.,'.includes(char) ? 0.55 : 1.14))
    const total = advances.reduce((a, b) => a + b, 0)
    const full = height / 1.5
    const unit = Math.min(full, 318 / total)
    const y = top + (full - unit) * 0.75
    let x = CENTER - (total * unit) / 2
    ;[...text].forEach((char, i) => {
      const color = this.tone === 'color' ? DIGIT_COLORS[i % DIGIT_COLORS.length] : this.ink
      for (const stroke of GLYPHS[char]) {
        this.stroke(smooth(stroke).map(([a, b]): Point => [x + a * unit, y + b * unit]), color, unit * 0.17)
      }
      x += advances[i] * unit
    })
  }

  private blob(x: number, y: number, r: number, color: string, alpha: number) {
    const wobble = () => r * (0.85 + this.random() * 0.3)
    const points = Array.from({ length: 9 }, (_, i): Point => {
      const angle = (i / 8) * Math.PI * 2
      return [x + Math.cos(angle) * wobble(), y + Math.sin(angle) * wobble()]
    })
    points[8] = points[0]
    this.c.globalAlpha = alpha
    this.c.fillStyle = color
    this.c.fill(new Path2D(toPath(points)))
    this.c.globalAlpha = 1
  }

  /** 彩色用顏色分運動；黑白分不出來，改用形狀：實心、圈圈、塗鴉。 */
  mark(mark: Mark, x: number, y: number, r: number) {
    if (this.tone === 'color') return this.blob(x, y, r, MARK_COLORS[mark], 1)
    if (mark === 'bike') {
      const ring = Array.from({ length: 12 }, (_, i): Point => {
        const angle = (i / 11) * 7 - 1
        return [x + Math.cos(angle) * r * 0.9, y + Math.sin(angle) * r * 0.9]
      })
      return this.stroke(ring, this.ink, r * 0.36)
    }
    if (mark === 'swim') {
      const zigzag = Array.from({ length: 8 }, (_, i): Point => [
        x - r + (i / 7) * r * 2,
        y + (i % 2 ? 1 : -1) * r * (0.8 + this.random() * 0.3),
      ])
      return this.stroke(zigzag, this.ink, r * 0.4)
    }
    this.blob(x, y, r, this.ink, 1)
  }

  /** 一天的記號；同一天做了好幾種運動，就縮小排在一起。 */
  day(marks: Mark[], x: number, y: number, r: number) {
    if (marks.length === 0) return this.blob(x, y, r, this.ink, 0.38)
    if (marks.length === 1) return this.mark(marks[0], x, y, r)
    const spots = marks.length === 2 ? [[-0.72, 0], [0.72, 0]] : [[-0.72, 0.5], [0.72, 0.5], [0, -0.7]]
    marks.forEach((mark, i) => this.mark(mark, x + spots[i][0] * r, y + spots[i][1] * r, r * 0.66))
  }

  legend(baseline: number) {
    ;(['swim', 'bike', 'run'] as const).forEach((mark, i) => {
      const x = 72 + i * 92
      this.mark(mark, x, baseline - 6, 7)
      this.text(mark, x + 14, baseline, 20, 'left')
    })
  }
}

/** 下半部的內容從 top 開始畫，回傳最低的位置。 */
function drawDays(pen: Pen, view: View, top: number) {
  if (view.period === 'week') {
    view.days.forEach(({ marks, text }, i) => {
      const y = top + 14 + i * 36
      pen.text('MTWTFSS'[i], 92, y + 7, 20)
      pen.day(marks, 142, y, 9)
      if (text) pen.text(text, 176, y + 7, 22, 'left')
    })
    return top + 14 + 6 * 36 + 9
  }
  if (view.period === 'month') {
    ;[...'MTWTFSS'].forEach((day, i) => pen.text(day, 54 + i * 42, top + 6, 18))
    const offset = weekday(view.start)
    view.days.forEach(({ marks }, i) => {
      const cell = offset + i
      pen.day(marks, 54 + (cell % 7) * 42, top + 32 + Math.floor(cell / 7) * 42, 8.5)
    })
    return top + 32 + Math.floor((offset + view.days.length - 1) / 7) * 42 + 9
  }
  view.days.forEach(({ marks }, i) => {
    pen.day(marks, 33 + (i % YEAR_COLUMNS) * 14, top + Math.floor(i / YEAR_COLUMNS) * 14, 4.6)
  })
  return top + Math.floor((view.days.length - 1) / YEAR_COLUMNS) * 14 + 5
}

/**
 * 在透明底上畫一張貼圖。
 *
 * @param withDetails 大數字下面的兩個小數據，只有網頁主畫面會放，分享的貼圖沒有
 */
export function drawSticker(canvas: HTMLCanvasElement, view: View, tone: Tone, withDetails = false) {
  const shift = withDetails ? DETAILS_HEIGHT : 0
  // 先畫在夠高的圖層，知道內容多高之後再決定輸出大小
  const layer = document.createElement('canvas')
  layer.width = WIDTH * SCALE
  layer.height = 640 * SCALE
  const c = layer.getContext('2d')!
  c.scale(SCALE, SCALE)
  c.lineCap = c.lineJoin = 'round'
  const pen = new Pen(c, tone)

  pen.text(view.title, CENTER, 42, 28)
  pen.number(view.headline, 62, 90)
  pen.text(view.label, CENTER, 190, 24)
  if (withDetails) pen.details(view.details, 224)
  let bottom = drawDays(pen, view, 222 + shift)
  if (view.sport === 'tri') {
    bottom += 32
    pen.legend(bottom)
  }

  canvas.width = layer.width
  canvas.height = Math.max(MIN_HEIGHT + shift, Math.ceil(bottom) + 16) * SCALE
  // 整張一起加陰影，筆畫重疊的地方才不會有陰影線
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
