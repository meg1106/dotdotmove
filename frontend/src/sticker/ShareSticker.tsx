import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { monthTitle } from '../month'
import { addBackdrop, BACKDROPS, drawMonthSticker, INKS, type MonthData, type Tone } from './drawMonthSticker'
import { HandText } from './HandText'

const TONES: Record<Tone, string> = { color: '彩色', white: '全白', black: '全黑' }

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('無法產生圖片'))), 'image/png'),
  )

/** 分享畫面：選顏色，複製去背貼圖或下載有底色的圖片。 */
export function ShareSticker({ data, onClose }: { data: MonthData; onClose: () => void }) {
  const [tone, setTone] = useState<Tone>('color')
  // 記住提示屬於哪個顏色，換顏色後就不再顯示
  const [notice, setNotice] = useState<{ tone: Tone; text: string }>()
  const canvas = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => drawMonthSticker(canvas.current!, data, tone), [data, tone])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const notify = (text: string) => setNotice({ tone, text })

  const copy = async () => {
    try {
      // Safari 要求在點擊當下就建立 ClipboardItem，所以傳 Promise 進去
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(canvas.current!) })])
      notify('已複製，可以貼上了')
    } catch {
      notify('這個瀏覽器不能複製圖片，請改用下載')
    }
  }

  const download = async () => {
    try {
      const url = URL.createObjectURL(await toPng(addBackdrop(canvas.current!, tone)))
      const link = document.createElement('a')
      link.href = url
      link.download = `fithabit-${data.month}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      notify('已下載')
    } catch {
      notify('無法產生圖片，請重新整理再試')
    }
  }

  return (
    <main className="screen share" style={{ background: BACKDROPS[tone], color: INKS[tone] }}>
      <header>
        <button type="button" autoFocus aria-label="返回 back" onClick={onClose}><HandText size={22}>back</HandText></button>
      </header>
      <canvas ref={canvas} role="img" aria-label={`${monthTitle(data.month)}的健身貼圖`} />
      <div className="tools">
        <fieldset>
          <legend>顏色</legend>
          {(Object.keys(TONES) as Tone[]).map((key) => (
            <label key={key} className={`swatch ${key}`} title={TONES[key]}>
              <input type="radio" name="tone" aria-label={TONES[key]} checked={tone === key} onChange={() => setTone(key)} />
            </label>
          ))}
        </fieldset>
        <button type="button" aria-label="複製 copy" onClick={copy}><HandText size={24}>copy</HandText></button>
        <button type="button" aria-label="下載 save" onClick={download}><HandText size={24}>save</HandText></button>
      </div>
      <p role="status">{notice?.tone === tone ? notice.text : 'copy 是去背貼圖，save 是有底色的圖片'}</p>
    </main>
  )
}
