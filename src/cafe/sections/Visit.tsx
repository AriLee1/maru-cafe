import { hoursSummary } from '../../data/hours'
import { cafeNow } from '../../lib/cafeTime'

export function Visit() {
  const { isOpen } = cafeNow()
  return (
    <section id="hours" className="visit">
      <div>
        <p className="eyebrow">Visit</p>
        <h2>{isOpen ? 'We’re open — come on in.' : 'See you in the morning.'}</h2>
      </div>
      <div>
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
