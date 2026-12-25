import { useEffect, useState } from 'react'
import { fetchGymDays, type TrainingDay } from './api'
import { taipeiToday } from './month'
import { GymMonth } from './sticker/GymMonth'

export function App({ today = taipeiToday() }: { today?: string }) {
  const [days, setDays] = useState<TrainingDay[]>()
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

  if (failed) {
    return (
      <main className="screen message" role="alert">
        <p>讀不到運動紀錄，請確認後端已經啟動。</p>
        <button type="button" onClick={() => setAttempt(attempt + 1)}>再試一次</button>
      </main>
    )
  }
  if (!days) return <main className="screen message"><p>讀取中…</p></main>
  if (days.length === 0) {
    return <main className="screen message"><p>還沒有健身紀錄。先匯入運動檔案，再把類型改成健身。</p></main>
  }
  return <GymMonth days={days} today={today} />
}
