import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { fetchGymDays } from './api'
import { drawMonthSticker } from './sticker/drawMonthSticker'

vi.mock('./api')
vi.mock('./sticker/drawMonthSticker', () => ({
  STICKER: { width: 1080, height: 1440 },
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
  await user.click(await screen.findByRole('button', { name: '複製圖片' }))
  await user.click(screen.getByRole('radio', { name: '全黑' }))

  await act(async () => finish())

  expect(screen.queryByText(/已複製/)).toBeNull()
})
