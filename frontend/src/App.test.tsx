import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { fetchTrainingDays, type TrainingDay, type WorkoutType } from './api'
import { addBackdrop, drawSticker } from './sticker/drawSticker'

vi.mock('./api')
vi.mock('./sticker/drawSticker', () => ({
  addBackdrop: vi.fn(),
  drawSticker: vi.fn(),
}))

const day = (date: string, type: WorkoutType): TrainingDay => ({ date, type, sessions: 1, durationSeconds: 1800, distanceMeters: 5000 })
const DAYS = [day('2026-03-13', 'STRENGTH'), day('2026-05-12', 'STRENGTH'), day('2026-06-02', 'RUN')]

const button = (name: RegExp | string) => screen.getByRole<HTMLButtonElement>('button', { name })
const click = (name: RegExp | string) => userEvent.click(button(name))
const title = (name: string) => screen.findByRole('heading', { name })
const open = async (today = '2026-07-15') => {
  render(<App today={today} />)
  await screen.findByRole('button', { name: /分享/ })
}
const lastDrawn = () => vi.mocked(drawSticker).mock.lastCall!

beforeEach(() => {
  vi.mocked(fetchTrainingDays).mockResolvedValue(DAYS)
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('一開始顯示最近有去健身房的月份', async () => {
  await open()

  expect(await title('2026 年 5 月')).toBeTruthy()
  expect(lastDrawn().slice(1)).toEqual([expect.objectContaining({ sport: 'gym', headline: '1' }), 'color', true])
})

it('沒有健身紀錄時，先顯示有紀錄的運動', async () => {
  vi.mocked(fetchTrainingDays).mockResolvedValue([day('2026-06-02', 'RUN')])
  await open()

  expect(button(/跑步/).ariaPressed ?? button(/跑步/).getAttribute('aria-pressed')).toBe('true')
})

it('可以切到前後月份，但不會超出範圍', async () => {
  await open('2026-06-20')

  await click('下一月')
  expect(button('下一月').disabled).toBe(true)
  for (let i = 0; i < 3; i++) await click('上一月')
  expect(await title('2026 年 3 月')).toBeTruthy()
  expect(button('上一月').disabled).toBe(true)
})

it('切到週時，停在最近有運動的那一週', async () => {
  await open()
  await click(/年 year/)
  expect(await title('2026 年')).toBeTruthy()

  await click(/週 week/)

  expect(await title('2026 年 5 月 11 日這一週')).toBeTruthy()
})

it('換運動時留在同一段時間', async () => {
  await open()
  await click(/跑步/)

  expect(await title('2026 年 5 月')).toBeTruthy()
  expect(lastDrawn()[1]).toMatchObject({ sport: 'run', headline: '0.0' })
})

it('分享時三種貼圖一起預覽，下載的是選到的那一張', async () => {
  vi.mocked(addBackdrop).mockReturnValue(document.createElement('canvas'))
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob()))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
  await open()
  vi.mocked(drawSticker).mockClear()
  await click(/分享/)
  const drawn = vi.mocked(drawSticker).mock.calls
  expect(drawn.map((call) => call.slice(2))).toEqual([['color'], ['white'], ['black']])

  await userEvent.click(screen.getByRole('radio', { name: '全黑' }))
  await click(/下載/)

  expect(addBackdrop).toHaveBeenCalledWith(drawn[2][0], 'black')
})

it('分享畫面平常沒有說明文字', async () => {
  await open()
  await click(/分享/)

  expect(screen.getByRole('status').textContent).toBe('')
})

it('從分享返回時，留在原本的月份，焦點回到分享按鈕', async () => {
  await open()
  await click('上一月')
  await click(/分享/)
  expect(screen.queryByRole('button', { name: '上一月' })).toBeNull()

  await userEvent.keyboard('{Escape}')

  expect(await title('2026 年 4 月')).toBeTruthy()
  expect(document.activeElement).toBe(button(/分享/))
})

it('完全沒有紀錄時說明怎麼開始', async () => {
  vi.mocked(fetchTrainingDays).mockResolvedValue([])
  render(<App />)

  expect(await screen.findByText(/還沒有運動紀錄/)).toBeTruthy()
})

it('讀不到資料時可以重試', async () => {
  vi.mocked(fetchTrainingDays).mockRejectedValueOnce(new Error('HTTP 500'))
  render(<App today="2026-05-20" />)
  await userEvent.click(await screen.findByRole('button', { name: '再試一次' }))

  expect(await title('2026 年 5 月')).toBeTruthy()
})

it('重複請求時，先發出的那次失敗不會蓋掉結果', async () => {
  let failFirst = () => {}
  vi.mocked(fetchTrainingDays).mockImplementationOnce(
    () => new Promise((_, reject) => (failFirst = () => reject(new Error('HTTP 500')))),
  )
  render(<App today="2026-05-20" />, { wrapper: StrictMode })
  await title('2026 年 5 月')

  await act(async () => failFirst())

  expect(screen.queryByRole('alert')).toBeNull()
})

it('複製途中換了顏色再換回來，不會說已複製', async () => {
  let finish = () => {}
  const user = userEvent.setup()
  vi.stubGlobal('ClipboardItem', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {})
  vi.spyOn(navigator.clipboard, 'write').mockImplementation(() => new Promise((resolve) => (finish = resolve)))
  await open()
  await user.click(button(/分享/))
  await user.click(button(/複製/))
  await user.click(screen.getByRole('radio', { name: '全黑' }))
  await user.click(screen.getByRole('radio', { name: '彩色' }))

  await act(async () => finish())

  expect(screen.queryByText(/已複製/)).toBeNull()
})

it('下載的圖片有底色', async () => {
  const saved: string[] = []
  const withBackdrop = document.createElement('canvas')
  vi.mocked(addBackdrop).mockReturnValue(withBackdrop)
  const exported: HTMLCanvasElement[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, done) {
    exported.push(this)
    done(new Blob())
  })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    saved.push(this.download)
  })
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
  await open()
  await click(/分享/)

  await click(/下載/)

  expect(await screen.findByText('已下載')).toBeTruthy()
  expect(saved).toEqual(['dotdotmove-gym-month-2026-05-01.png'])
  expect(exported).toEqual([withBackdrop])
})

it('再按一次複製時，先收起上一次的結果', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('ClipboardItem', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {})
  let fail = () => {}
  vi.spyOn(navigator.clipboard, 'write')
    .mockResolvedValueOnce()
    .mockImplementationOnce(() => new Promise((_, reject) => (fail = () => reject(new Error('NotAllowedError')))))
  await open()
  await user.click(button(/分享/))
  await user.click(button(/複製/))
  expect(await screen.findByText(/已複製/)).toBeTruthy()

  await user.click(button(/複製/))
  expect(screen.queryByText(/已複製/)).toBeNull()

  await act(async () => fail())
  expect(screen.getByText(/無法複製/)).toBeTruthy()
})

it('空白月份切到跨年的那一週再切回來，還是原本的月份', async () => {
  await open('2027-01-15')
  for (let i = 0; i < 8; i++) await click('下一月')
  expect(await title('2027 年 1 月')).toBeTruthy()

  await click(/週 week/)
  expect(await title('2026 年 12 月 28 日這一週')).toBeTruthy()
  await click(/月 month/)

  expect(await title('2027 年 1 月')).toBeTruthy()
})
