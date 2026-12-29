import { useEffect, useState } from 'react'

const query = '(prefers-reduced-motion: reduce)'

/** True when the visitor asked for less motion; follows changes live. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}
