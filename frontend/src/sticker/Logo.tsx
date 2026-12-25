import { LETTER_GAP, layoutText, PEN_WIDTH, toPath, type Point } from './handwriting'

const DOTS = ['#ffd166', '#6fb7ff', '#ff6b5e']
/** 手繪圓點的邊緣起伏，1 是正圓。 */
const WOBBLE = [1.02, 0.95, 1.06, 0.97, 1.04, 0.94, 1.03, 0.98]

function dotPath(x: number, y: number, r: number) {
  const points = WOBBLE.map((wobble, i): Point => {
    const angle = (i / WOBBLE.length) * Math.PI * 2
    return [x + Math.cos(angle) * r * wobble, y + Math.sin(angle) * r * wobble]
  })
  return toPath([...points, points[0]])
}

/** 標誌：手寫的 dotdotmove，三個 o 換成彩色的點。 */
export function Logo({ size }: { size: number }) {
  const gap = LETTER_GAP * size
  let x = 0
  let dot = 0
  const shapes = [...'dotdotmove'].map((char, i) => {
    const { width, strokes } = layoutText(char, size)
    const left = x
    x += width + gap
    if (char === 'o') {
      const ys = strokes.flat().map(([, y]) => y)
      const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
      const r = Math.max(width, bottom - top) * 0.54
      return <path key={i} data-dot fill={DOTS[dot++]} stroke="none" d={dotPath(left + width / 2, (top + bottom) / 2, r)} />
    }
    return strokes.map((stroke, j) => <path key={`${i}-${j}`} d={toPath(stroke.map(([a, b]): Point => [left + a, b]))} />)
  })
  const pad = size * 0.08
  const [top, bottom] = [size * 0.72, size * 0.36]
  const width = x - gap + pad * 2
  return (
    <svg
      role="img"
      aria-label="dotdotmove"
      width={width}
      height={top + bottom}
      viewBox={`${-pad} ${-top} ${width} ${top + bottom}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={size * PEN_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes}
    </svg>
  )
}
