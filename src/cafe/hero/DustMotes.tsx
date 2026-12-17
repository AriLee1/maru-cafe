import { useEffect, useRef } from 'react'

/**
 * Dust drifting in the sunbeams. Motes glow brighter near the sun's beam line,
 * and a tap scatters a little puff of them.
 * Reads the sun position from the CSS vars the Hero sets (--sun-x, --sun-y).
 */
export function DustMotes({ host }: { host: React.RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const el = host.current
    if (!canvas || !el) return
    const ctx = canvas.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const sunColor = getComputedStyle(el).getPropertyValue('--maru-sun').trim() || '#f6d58e'

    type Mote = { x: number; y: number; vx: number; vy: number; r: number; life: number }
    let motes: Mote[] = []
    let w = 0
    let h = 0

    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round((w * h) / 9000)
      motes = Array.from({ length: count }, () => spawn(Math.random() * w, Math.random() * h))
    }
    const spawn = (x: number, y: number, burst = false): Mote => ({
      x,
      y,
      vx: (Math.random() - 0.5) * (burst ? 1.6 : 0.15),
      vy: (Math.random() - 0.5) * (burst ? 1.6 : 0.1) - 0.03,
      r: Math.random() * 1.6 + 0.4,
      life: burst ? 1 : Infinity,
    })

    const onTap = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      for (let i = 0; i < 28; i++) motes.push(spawn(e.clientX - rect.left, e.clientY - rect.top, true))
    }
    el.addEventListener('pointerdown', onTap)

    let raf = 0
    const draw = () => {
      const sx = parseFloat(el.style.getPropertyValue('--sun-x')) || 0.5
      const sy = parseFloat(el.style.getPropertyValue('--sun-y')) || 0.2
      // Beam runs from the sun (top) down across the room; brightness falls off with distance to it.
      const ax = sx * w
      const ay = sy * h * 0.6
      const bx = w * (1 - sx) * 0.6 + w * 0.2
      const by = h
      const len = Math.hypot(bx - ax, by - ay)

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = sunColor
      motes = motes.filter((m) => m.life > 0)
      for (const m of motes) {
        if (!reduce) {
          m.x += m.vx + Math.sin((m.y + performance.now() * 0.02) * 0.01) * 0.08
          m.y += m.vy
          m.vx *= m.life === Infinity ? 1 : 0.97
          m.vy *= m.life === Infinity ? 1 : 0.97
          if (m.life !== Infinity) m.life -= 0.008
        }
        if (m.x < 0) m.x += w
        if (m.x > w) m.x -= w
        if (m.y < 0) m.y += h
        if (m.y > h) m.y -= h
        const dist = Math.abs((by - ay) * m.x - (bx - ax) * m.y + bx * ay - by * ax) / len
        const inBeam = Math.max(0, 1 - dist / (w * 0.22))
        const a = (0.15 + inBeam * 0.85) * (m.life === Infinity ? 1 : m.life)
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r * (0.6 + inBeam), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      el.removeEventListener('pointerdown', onTap)
    }
  }, [host])

  return <canvas ref={canvasRef} className="dust" aria-hidden />
}
