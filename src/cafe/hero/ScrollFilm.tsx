import { useEffect, useRef } from 'react'
import { FILM_INTRO, film } from './film'

/**
 * Plays the entrance film at the speed of the visitor's scroll.
 * `progress` is a ref (0–1) updated by the Hero; this component never re-renders per frame.
 * The clip is fetched as a Blob so seeking is instant in every browser.
 */
export function ScrollFilm({ progress }: { progress: React.MutableRefObject<number> }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches
  const src = isMobile ? film.mobile : film.desktop
  const poster = isMobile ? film.mobilePoster : film.poster

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let objectUrl: string | null = null
    let raf = 0
    let cancelled = false

    fetch(src)
      .then((r) => r.blob())
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        video.src = objectUrl
      })
      .catch(() => {
        video.src = src // fall back to streaming
      })

    // iOS needs a play/pause before it will paint seeked frames.
    const prime = () => {
      video.play().then(() => video.pause()).catch(() => {})
      window.removeEventListener('touchstart', prime)
    }
    window.addEventListener('touchstart', prime, { passive: true })

    // One seek in flight at a time. While the decoder is busy, only the latest
    // target is remembered (`pending`) and applied when 'seeked' fires, so fast
    // scrolling never piles up stale seeks.
    const HALF_FRAME = 1 / 48 // the film is 24 fps
    let pending: number | null = null
    const seek = (t: number) => {
      if (video.seeking) pending = t
      else if (Math.abs(video.currentTime - t) > HALF_FRAME) video.currentTime = t
    }
    const onSeeked = () => {
      if (pending === null) return
      const t = pending
      pending = null
      seek(t)
    }
    video.addEventListener('seeked', onSeeked)

    let shown = 0
    const tick = () => {
      const d = video.duration
      if (d) {
        // hold the first frame through the logo intro, then play across the rest
        const f = Math.min(1, Math.max(0, (progress.current - FILM_INTRO) / (1 - FILM_INTRO)))
        const target = f * (d - 0.05)
        shown += (target - shown) * 0.08 // ease toward the scroll position
        if (Math.abs(target - shown) < 0.001) shown = target
        seek(shown)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      video.removeEventListener('seeked', onSeeked)
      window.removeEventListener('touchstart', prime)
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src, progress])

  return (
    <video
      ref={videoRef}
      className="hero-film"
      poster={poster}
      muted
      playsInline
      preload="auto"
      aria-hidden
    />
  )
}
