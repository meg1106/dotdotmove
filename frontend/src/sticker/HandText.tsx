import { layoutText, PEN_WIDTH, toPath } from './handwriting'

/** 介面上的手寫字。只負責外觀，按鈕的名稱由外層的 aria-label 提供。 */
export function HandText({ children, size = 24 }: { children: string; size?: number }) {
  const { width, strokes } = layoutText(children, size)
  const pad = size * 0.08
  const [top, bottom] = [size * 0.72, size * 0.36]
  return (
    <svg
      aria-hidden="true"
      width={width + pad * 2}
      height={top + bottom}
      viewBox={`${-pad} ${-top} ${width + pad * 2} ${top + bottom}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={size * PEN_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {strokes.map((stroke, i) => <path key={i} d={toPath(stroke)} />)}
    </svg>
  )
}
