/** 去健身房的日期（YYYY-MM-DD），由舊到新。 */
export async function fetchGymDays(): Promise<string[]> {
  const response = await fetch('/api/stats/training-days?type=STRENGTH')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}
