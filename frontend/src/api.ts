export interface TrainingDay {
  /** 台灣日期，YYYY-MM-DD */
  date: string
  sessions: number
  durationSeconds: number
}

/** 去健身房的日子，由舊到新。 */
export async function fetchGymDays(): Promise<TrainingDay[]> {
  const response = await fetch('/api/stats/training-days?type=STRENGTH')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
