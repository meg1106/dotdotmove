import { useEffect, useState } from 'react'
import { fetchTrainingDays, type TrainingDay } from './api'
import { Journal } from './Journal'
import { taipeiToday } from './period'

export function App({ today = taipeiToday() }: { today?: string }) {
  const [days, setDays] = useState<TrainingDay[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true // 只採用最新一次請求的結果
    setFailed(false)
    fetchTrainingDays().then(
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
    return <main className="screen message"><p>還沒有運動紀錄，請先匯入手錶的運動檔案。</p></main>
  }
  return <Journal days={days} today={today} />
}
