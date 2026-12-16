import { CAFE_TIME_ZONE, hours } from '../data/hours'

export type CafeNow = {
  weekday: number // 0 = Sunday
  minutes: number // minutes since local midnight
  isOpen: boolean
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Current time at the cafe, and whether it is open. */
export function cafeNow(date = new Date()): CafeNow {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CAFE_TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const weekday = WEEKDAYS.indexOf(get('weekday'))
  const minutes = Number(get('hour')) * 60 + Number(get('minute'))
  const today = hours[weekday]
  const isOpen = !!today && minutes >= toMinutes(today.open) && minutes < toMinutes(today.close)
  return { weekday, minutes, isOpen }
}

/**
 * 0 → sunrise side, 1 → sunset side. Drives the lattice-shadow angle of the sun clock.
 * Mapped over a 6 AM – 6 PM day, clamped outside it.
 */
export function sunProgress(minutes: number): number {
  return Math.min(1, Math.max(0, (minutes - 6 * 60) / (12 * 60)))
}
