import { useEffect, useState } from 'react'
import { fetchGymDays } from './api'
import { taipeiToday } from './month'
import { MonthSticker } from './sticker/MonthSticker'

export function App({ today = taipeiToday() }: { today?: string }) {
  const [days, setDays] = useState<string[]>()
  const [failed, setFailed] = useState(false)

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true // 只採用最新一次請求的結果
    setFailed(false)
    fetchGymDays().then(
      (result) => current && setDays(result),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [attempt])

  return (
    <main>
      <h1>FitHabit</h1>
      {failed ? (
        <div className="message" role="alert">
          <p>讀不到運動紀錄，請確認後端已經啟動。</p>
          <button type="button" onClick={() => setAttempt(attempt + 1)}>再試一次</button>
        </div>
      ) : !days ? (
        <p className="message">讀取中…</p>
      ) : days.length === 0 ? (
        <p className="message">還沒有健身紀錄。先匯入運動檔案，再把類型改成健身。</p>
      ) : (
        <MonthSticker days={days} today={today} />
      )}
    </main>
  )
}
