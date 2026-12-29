import { useCallback, useState } from 'react'
import { BagelScene } from './BagelScene'
import { flavors } from './flavors'
import { useReducedMotion } from './useReducedMotion'

export function BagelApp() {
  const [flavor, setFlavor] = useState(flavors[0])
  const [squished, setSquished] = useState(0)
  const reducedMotion = useReducedMotion()
  const onSquish = useCallback(() => setSquished((n) => n + 1), [])

  return (
    <div className="bagel-page">
      <header className="bagel-top">
        <a href="../" className="bagel-link">
          ← Play
        </a>
        <h1 className="bagel-title">Chewy Bagel</h1>
        <a href="../../" className="bagel-link bagel-link--end">
          Café
        </a>
      </header>

      <div className="bagel-stage">
        <BagelScene flavor={flavor} reducedMotion={reducedMotion} onSquish={onSquish} />
      </div>

      <footer className="bagel-bottom">
        <div className="flavor-chips" role="group" aria-label="Bagel flavor">
          {flavors.map((f) => (
            <button
              key={f}
              type="button"
              className="flavor-chip"
              aria-pressed={f === flavor}
              onClick={() => setFlavor(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="bagel-hint">Press, pull, let go.</p>
        <p className="bagel-count">
          Squished <strong>{squished}</strong> {squished === 1 ? 'time' : 'times'}
        </p>
      </footer>
    </div>
  )
}
