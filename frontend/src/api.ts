export type WorkoutType = 'RUN' | 'BIKE' | 'SWIM' | 'STRENGTH' | 'OTHER'

/** 某一天做的某一類運動。 */
export interface TrainingDay {
  /** 台灣日期，YYYY-MM-DD */
  date: string
  type: WorkoutType
  sessions: number
  durationSeconds: number
  distanceMeters: number
}

/** 全部有運動的日子，由舊到新。 */
export async function fetchTrainingDays(): Promise<TrainingDay[]> {
  const response = await fetch('/api/stats/training-days')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
