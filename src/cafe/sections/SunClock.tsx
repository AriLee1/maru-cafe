import { useEffect, useState } from 'react'
import { hoursSummary } from '../../data/hours'
import { cafeNow, sunProgress } from '../../lib/cafeTime'

/**
 * Sun clock (first pass): a hanok lattice window whose shadow swings with the cafe's local time.
 * Next step: richer light, shadow falling across the maru floor, sunset tint after closing.
 */
export function SunClock() {
  const [now, setNow] = useState(() => cafeNow())

  useEffect(() => {
    const id = setInterval(() => setNow(cafeNow()), 60_000)
    return () => clearInterval(id)
  }, [])

  const p = sunProgress(now.minutes)
  const skew = -35 + p * 70 // shadow leans from left (morning) to right (afternoon)

  return (
    <section id="hours" className={`sunclock ${now.isOpen ? 'is-open' : 'is-closed'}`}>
      <div className="sunclock-stage" aria-hidden>
        <div className="lattice-shadow" style={{ transform: `skewX(${skew}deg)` }} />
      </div>
      <div className="sunclock-info">
        <p className="status">{now.isOpen ? 'We’re open — come on in.' : 'See you in the morning.'}</p>
        <ul className="hours-list">
          {hoursSummary.map((h) => (
            <li key={h.days}>
              <span>{h.days}</span>
              <span>{h.time}</span>
            </li>
          ))}
        </ul>
        <p className="tz-note">Hours in Central Time</p>
      </div>
    </section>
  )
}
