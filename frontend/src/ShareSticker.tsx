import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { addBackdrop, BACKDROPS, drawSticker, INKS, type Tone } from './sticker/drawSticker'
import { HandText } from './sticker/HandText'
import type { View } from './view'

const TONES: Record<Tone, string> = { color: '彩色', white: '全白', black: '全黑' }

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('無法產生圖片'))), 'image/png'),
  )

/** 分享畫面：選顏色，複製去背貼圖或下載有底色的圖片。 */
export function ShareSticker({ view, onClose }: { view: View; onClose: () => void }) {
  const [tone, setTone] = useState<Tone>('color')
  const [notice, setNotice] = useState('')
  const action = useRef(0)
  const canvas = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => drawSticker(canvas.current!, view, tone), [view, tone])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const changeTone = (next: Tone) => {
    action.current++
    setNotice('')
    setTone(next)
  }

  /** 完成時如果已經換了顏色或按了別的按鈕，就不顯示舊的結果。 */
  const run = async (work: () => Promise<void>, done: string, failed: string) => {
    const current = ++action.current
    setNotice('')
    const text = await work().then(() => done, () => failed)
    if (current === action.current) setNotice(text)
  }

  const copy = () =>
    run(
      // Safari 要求在點擊當下就建立 ClipboardItem，所以傳 Promise 進去
      async () => navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(canvas.current!) })]),
      '已複製，可以貼上了',
      '這個瀏覽器不能複製圖片，請改用 save',
    )

  const download = () =>
    run(
      async () => {
        const url = URL.createObjectURL(await toPng(addBackdrop(canvas.current!, tone)))
        const link = document.createElement('a')
        link.href = url
        link.download = `dotdotmove-${view.sport}-${view.period}-${view.start}.png`
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      },
      '已下載',
      '無法產生圖片，請重新整理再試',
    )

  return (
    <main className="screen share" style={{ background: BACKDROPS[tone], color: INKS[tone] }}>
      <header>
        <button type="button" autoFocus aria-label="返回 back" onClick={onClose}><HandText size={22}>back</HandText></button>
      </header>
      <canvas ref={canvas} role="img" aria-label={`貼圖：${view.summary}`} />
      <div className="tools">
        <fieldset>
          <legend>顏色</legend>
          {(Object.keys(TONES) as Tone[]).map((key) => (
            <label key={key} className={`swatch ${key}`} title={TONES[key]}>
              <input type="radio" name="tone" aria-label={TONES[key]} checked={tone === key} onChange={() => changeTone(key)} />
            </label>
          ))}
        </fieldset>
        <button type="button" aria-label="複製 copy" onClick={copy}><HandText size={24}>copy</HandText></button>
        <button type="button" aria-label="下載 save" onClick={download}><HandText size={24}>save</HandText></button>
      </div>
      <p role="status">{notice || 'copy 是去背貼圖，save 是有底色的圖片'}</p>
    </main>
  )
}
