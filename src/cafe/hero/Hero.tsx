import { useEffect, useRef } from 'react'
import { Wordmark } from '../../components/Wordmark'
import { cafeNow, sunProgress } from '../../lib/cafeTime'
import { DustMotes } from './DustMotes'
import { PlaceholderRoom } from './PlaceholderRoom'
import { ScrollFilm } from './ScrollFilm'
import { chapters, film } from './film'

/** Draws "M:ARU" in a chapter title with the brand wordmark (oak colon). */
function withWordmark(text: string) {
  const [before, after] = text.split('M:ARU')
  if (after === undefined) return text
  return (
    <>
      {before}
      <Wordmark />
      {after}
    </>
  )
}

/**
 * Hero: a tall scroll section with a sticky stage.
 *  - Scroll → plays the entrance film (or pushes into the placeholder room).
 *  - Pointer / finger → moves the sun: beams, lattice shadow and dust follow it.
 *  - Idle → the sun sits where it really is right now at the cafe (Chicago time);
 *    after closing it turns to evening light.
 * Per-frame values go through CSS variables, never React state.
 * `onWordmarkPassed` fires only when the big intro M:ARU leaves or returns
 * (chapter 0 ends, or the hero is scrolled past), so the page can show its corner logo.
 */
export function Hero({ onWordmarkPassed }: { onWordmarkPassed?: (passed: boolean) => void }) {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const progress = useRef(0)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    const now = cafeNow()
    stage.classList.toggle('is-evening', !now.isOpen)
    const home = { x: 0.2 + sunProgress(now.minutes) * 0.6, y: 0.12 }
    const target = { ...home }
    const sun = { ...home }
    let idleTimer = 0

    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      target.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
      target.y = Math.min(0.6, Math.max(0, (e.clientY - r.top) / r.height))
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => Object.assign(target, home), 4000) // drift back to "real" sun
    }

    let raf = 0
    let wordmarkPassed: boolean | null = null
    const tick = () => {
      const rect = section.getBoundingClientRect()
      const max = section.offsetHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, -rect.top / max)) : 0
      progress.current = p
      sun.x += (target.x - sun.x) * 0.08
      sun.y += (target.y - sun.y) * 0.08
      stage.style.setProperty('--p', p.toFixed(4))
      stage.style.setProperty('--sun-x', sun.x.toFixed(4))
      stage.style.setProperty('--sun-y', sun.y.toFixed(4))
      let active = 0
      chapters.forEach((c, i) => {
        if (p >= c.at) active = i
      })
      if (stage.dataset.chapter !== String(active)) stage.dataset.chapter = String(active)
      const passed = active > 0 || rect.bottom <= 0
      if (passed !== wordmarkPassed) {
        wordmarkPassed = passed
        onWordmarkPassed?.(passed)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    //stage.addEventListener('pointermove', onMove)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(idleTimer)
      stage.removeEventListener('pointermove', onMove)
    }
  }, [onWordmarkPassed])

  return (
    <section ref={sectionRef} className="hero" aria-label="Welcome to M:ARU">
      <div ref={stageRef} className="hero-stage" data-chapter="0">
        {film.ready ? <ScrollFilm progress={progress} /> : <PlaceholderRoom />}

        {/* sunlight layers */}
        <div className="sun-glow" aria-hidden />
        <div className="sun-beams" aria-hidden />
        <div className="lattice-shadow" aria-hidden />
        <DustMotes host={stageRef} />

        <div className="hero-chapters">
          {chapters.map((c, i) => (
            <article key={i} className="hero-chapter" data-index={i}>
              {c.title === null ? (
                <h1 className="hero-wordmark">
                  <Wordmark />
                </h1>
              ) : (
                <h2>{withWordmark(c.title)}</h2>
              )}
              <p>{c.body}</p>
              {'cta' in c && (
                <a className="hero-cta" href={c.cta.href}>
                  {c.cta.label}
                </a>
              )}
            </article>
          ))}
        </div>

        <p className="hero-hint" aria-hidden>
          Move the light · Scroll to step inside ↓
        </p>
      </div>
    </section>
  )
}
