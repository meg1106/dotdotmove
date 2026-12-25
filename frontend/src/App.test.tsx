import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { fetchGymDays } from './api'
import { addBackdrop, drawMonthSticker } from './sticker/drawMonthSticker'

vi.mock('./api')
vi.mock('./sticker/drawMonthSticker', () => ({
  STICKER: { width: 1080, height: 1440 },
  BACKDROPS: { color: '#2b2e36', white: '#2b2e36', black: '#efe6da' },
  addBackdrop: vi.fn(),
  drawMonthSticker: vi.fn(),
}))

const DAYS = ['2026-03-13', '2026-05-10', '2026-05-12']

beforeEach(() => {
  vi.mocked(fetchGymDays).mockResolvedValue(DAYS)
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('一開始顯示最近有去健身房的月份', async () => {
  render(<App today="2026-07-15" />)

  expect(await screen.findByRole('heading', { name: '2026 年 5 月' })).toBeTruthy()
  expect(drawMonthSticker).toHaveBeenLastCalledWith(expect.anything(), '2026-05', DAYS, 'color')
})

it('可以切到前後月份，但不會超出範圍', async () => {
  render(<App today="2026-05-20" />)
  await screen.findByRole('heading', { name: '2026 年 5 月' })

  expect(screen.getByRole<HTMLButtonElement>('button', { name: '下個月' }).disabled).toBe(true)
  await userEvent.click(screen.getByRole('button', { name: '上個月' }))
  expect(screen.getByRole('heading', { name: '2026 年 4 月' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: '上個月' }))
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '上個月' }).disabled).toBe(true)
})

it('換成全黑會重畫', async () => {
  render(<App today="2026-05-20" />)
  await userEvent.click(await screen.findByRole('radio', { name: '全黑' }))

  expect(drawMonthSticker).toHaveBeenLastCalledWith(expect.anything(), '2026-05', DAYS, 'black')
})

it('還沒有健身紀錄時說明怎麼開始', async () => {
  vi.mocked(fetchGymDays).mockResolvedValue([])
  render(<App today="2026-05-20" />)

  expect(await screen.findByText(/還沒有健身紀錄/)).toBeTruthy()
})

it('讀不到資料時可以重試', async () => {
  vi.mocked(fetchGymDays).mockRejectedValueOnce(new Error('HTTP 500'))
  render(<App today="2026-05-20" />)
  await userEvent.click(await screen.findByRole('button', { name: '再試一次' }))

  expect(await screen.findByRole('heading', { name: '2026 年 5 月' })).toBeTruthy()
})

it('重複請求時，先發出的那次失敗不會蓋掉結果', async () => {
  let failFirst = () => {}
  vi.mocked(fetchGymDays).mockImplementationOnce(
    () => new Promise((_, reject) => (failFirst = () => reject(new Error('HTTP 500')))),
  )
  render(<App today="2026-05-20" />, { wrapper: StrictMode })
  await screen.findByRole('heading', { name: '2026 年 5 月' })

  await act(async () => failFirst())

  expect(screen.queryByRole('alert')).toBeNull()
})

it('複製途中換了顏色，不會說新的貼圖已複製', async () => {
  let finish = () => {}
  const user = userEvent.setup()
  vi.stubGlobal('ClipboardItem', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {})
  vi.spyOn(navigator.clipboard, 'write').mockImplementation(() => new Promise((resolve) => (finish = resolve)))
  render(<App today="2026-05-20" />)
  await user.click(await screen.findByRole('button', { name: '複製貼圖' }))
  await user.click(screen.getByRole('radio', { name: '全黑' }))

  await act(async () => finish())

  expect(screen.queryByText(/已複製/)).toBeNull()
})

it.each([
  ['下載透明底', 'fithabit-2026-05.png', false],
  ['下載含背景', 'fithabit-2026-05-background.png', true],
])('%s', async (button, filename, hasBackdrop) => {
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
  render(<App today="2026-05-20" />)

  await userEvent.click(await screen.findByRole('button', { name: button }))

  await vi.waitFor(() => expect(saved).toEqual([filename]))
  expect(exported[0] === withBackdrop).toBe(hasBackdrop)
})
