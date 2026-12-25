import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { addBackdrop, drawSticker, type Tone } from './sticker/drawSticker'
import type { View } from './view'

const TONES: Record<Tone, string> = { color: '彩色', white: '全白', black: '全黑' }
const TONE_KEYS = Object.keys(TONES) as Tone[]

type Action = 'copy' | 'save'
const MESSAGES: Record<Action, { done: string; failed: string }> = {
  copy: { done: '已複製', failed: '無法複製，請改用下載' },
  save: { done: '已下載', failed: '無法下載，請重新整理再試' },
}

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('無法產生圖片'))), 'image/png'),
  )

/** 分享畫面：點一張貼圖，複製去背的或下載有底色的。 */
export function ShareSticker({ view, onClose }: { view: View; onClose: () => void }) {
  const [tone, setTone] = useState<Tone>('color')
  const [result, setResult] = useState<{ action: Action; ok: boolean }>()
  const latest = useRef(0)
  const canvases = useRef<Partial<Record<Tone, HTMLCanvasElement | null>>>({})

  useLayoutEffect(() => {
    for (const key of TONE_KEYS) drawSticker(canvases.current[key]!, view, key)
  }, [view])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  // 完成的打勾停一下就變回原本的圖示
  useEffect(() => {
    if (!result?.ok) return
    const timer = setTimeout(() => setResult(undefined), 2000)
    return () => clearTimeout(timer)
  }, [result])

  const changeTone = (next: Tone) => {
    latest.current++
    setResult(undefined)
    setTone(next)
  }

  /** 完成時如果已經換了貼圖或按了別的按鈕，就不顯示舊的結果。 */
  const run = async (action: Action, work: () => Promise<void>) => {
    const current = ++latest.current
    setResult(undefined)
    const ok = await work().then(() => true, () => false)
    if (current === latest.current) setResult({ action, ok })
  }

  const copy = () =>
    run('copy', async () =>
      // Safari 要求在點擊當下就建立 ClipboardItem，所以傳 Promise 進去
      navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(canvases.current[tone]!) })]),
    )

  const save = () =>
    run('save', async () => {
      const url = URL.createObjectURL(await toPng(addBackdrop(canvases.current[tone]!, tone)))
      const link = document.createElement('a')
      link.href = url
      link.download = `dotdotmove-${view.sport}-${view.period}-${view.start}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    })

  const icon = (action: Action) => <Icon name={result?.ok && result.action === action ? 'done' : action} />

  return (
    <main className="screen share">
      <header>
        <button type="button" className="round" autoFocus aria-label="關閉" onClick={onClose}><Icon name="close" /></button>
      </header>
      <fieldset>
        <legend className="hidden">貼圖：{view.summary}</legend>
        {TONE_KEYS.map((key) => (
          <label key={key} className={`card ${key}`}>
            <input type="radio" name="tone" className="hidden" aria-label={TONES[key]} checked={tone === key} onChange={() => changeTone(key)} />
            <canvas aria-hidden ref={(node) => { canvases.current[key] = node }} />
            {tone === key && <span className="check"><Icon name="done" /></span>}
          </label>
        ))}
      </fieldset>
      <p role="status" className={result && !result.ok ? undefined : 'hidden'}>
        {result && MESSAGES[result.action][result.ok ? 'done' : 'failed']}
      </p>
      <div className="tools">
        <button type="button" className="round" aria-label="下載" onClick={save}>{icon('save')}</button>
        <button type="button" className="round" aria-label="複製" onClick={copy}>{icon('copy')}</button>
      </div>
    </main>
  )
}
