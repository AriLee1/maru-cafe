// Opening hours, in the cafe's own time zone (not the visitor's).
export const CAFE_TIME_ZONE = 'America/Chicago'

export type DayHours = { open: string; close: string } | null // null = closed

// 0 = Sunday … 6 = Saturday
export const hours: Record<number, DayHours> = {
  0: { open: '08:00', close: '15:00' },
  1: null,
  2: { open: '07:00', close: '17:00' },
  3: { open: '07:00', close: '17:00' },
  4: { open: '07:00', close: '17:00' },
  5: { open: '07:00', close: '17:00' },
  6: { open: '08:00', close: '15:00' },
}

export const hoursSummary = [
  { days: 'Tue – Fri', time: '7:00 AM – 5:00 PM' },
  { days: 'Sat – Sun', time: '8:00 AM – 3:00 PM' },
  { days: 'Mon', time: 'Closed' },
]
