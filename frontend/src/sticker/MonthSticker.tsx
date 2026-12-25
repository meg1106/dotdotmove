import { useEffect, useRef, useState } from 'react'
import { monthOf, monthRange } from '../month'
import { addBackdrop, BACKDROPS, drawMonthSticker, type Tone } from './drawMonthSticker'

const TONES: Record<Tone, string> = { color: '彩色', white: '全白', black: '全黑' }

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('無法產生圖片'))), 'image/png'),
  )

export function MonthSticker({ days, today }: { days: string[]; today: string }) {
  const months = monthRange(days, monthOf(today))
  const [month, setMonth] = useState(monthOf(days[days.length - 1]))
  const [tone, setTone] = useState<Tone>('color')
  const [notice, setNotice] = useState({ sticker: '', text: '' })
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    drawMonthSticker(canvas.current!, month, days, tone)
  }, [month, days, tone])

  const index = months.indexOf(month)
  const [year, number] = month.split('-').map(Number)
  const title = `${year} 年 ${number} 月`

  // 記住提示屬於哪一張貼圖，換月份或顏色後就不再顯示
  const sticker = `${month} ${tone}`
  const notify = (text: string) => setNotice({ sticker, text })

  const copy = async () => {
    try {
      // Safari 要求在點擊當下就建立 ClipboardItem，所以傳 Promise 進去
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(canvas.current!) })])
      notify('已複製，可以貼上了')
    } catch {
      notify('這個瀏覽器不能複製圖片，請改用「下載透明底」')
    }
  }

  const download = async (image: HTMLCanvasElement, suffix = '') => {
    try {
      const url = URL.createObjectURL(await toPng(image))
      const link = document.createElement('a')
      link.href = url
      link.download = `fithabit-${month}${suffix}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      notify('無法產生圖片，請重新整理再試')
    }
  }

  return (
    <section className="sticker">
      <div className="months">
        <button type="button" aria-label="上個月" disabled={index <= 0} onClick={() => setMonth(months[index - 1])}>‹</button>
        <h2>{title}</h2>
        <button type="button" aria-label="下個月" disabled={index >= months.length - 1} onClick={() => setMonth(months[index + 1])}>›</button>
      </div>
      <div className="preview" style={{ background: BACKDROPS[tone] }}>
        <canvas ref={canvas} role="img" aria-label={`${title}的健身貼圖`} />
      </div>
      <fieldset>
        <legend>顏色</legend>
        {(Object.keys(TONES) as Tone[]).map((key) => (
          <label key={key}>
            <input type="radio" name="tone" checked={tone === key} onChange={() => setTone(key)} />
            {TONES[key]}
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="button" className="primary" onClick={copy}>複製貼圖</button>
        <button type="button" onClick={() => download(canvas.current!)}>下載透明底</button>
        <button type="button" onClick={() => download(addBackdrop(canvas.current!, tone), '-background')}>下載含背景</button>
      </div>
      <p className="notice" role="status">{(notice.sticker === sticker && notice.text) || '複製的貼圖是透明底，可以疊在限動的照片上。要傳到 LINE，請用「下載含背景」。'}</p>
    </section>
  )
}
