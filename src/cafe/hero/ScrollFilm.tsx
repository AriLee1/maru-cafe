import { useEffect, useRef } from 'react'
import { film } from './film'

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

    let shown = 0
    const tick = () => {
      const d = video.duration
      if (d && !video.seeking) {
        const target = progress.current * (d - 0.05)
        shown += (target - shown) * 0.18 // ease toward the scroll position
        if (Math.abs(video.currentTime - shown) > 1 / 60) video.currentTime = shown
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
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
