import { Environment } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Component, memo, type ReactNode, Suspense, useLayoutEffect, useMemo } from 'react'
import { Color, type PerspectiveCamera } from 'three'
import { Bagel } from './Bagel'

/** Read a brand color from tokens.css, so the 3D lights match the page. */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Fit the bagel (with room to stretch) in any aspect ratio, seen from ~38° above. */
function CameraRig() {
  const { camera, size } = useThree()
  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan((cam.fov * Math.PI) / 360)
    const dist = Math.max(1.4 / half, 2.0 / (half * aspect))
    cam.position.set(0, 0.62, 0.79).normalize().multiplyScalar(dist)
    cam.lookAt(0, -0.08, 0)
  }, [camera, size])
  return null
}

/** If the environment map can't load (offline, CDN down), keep the bagel and drop only the reflections. */
class Optional extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

type Props = { flavor: string; reducedMotion: boolean; onSquish: () => void }

export const BagelScene = memo(function BagelScene({ flavor, reducedMotion, onSquish }: Props) {
  const colors = useMemo(() => {
    const white = new Color(token('--maru-white'))
    return {
      key: new Color(token('--maru-sun')).lerp(white, 0.55), // warm morning sun
      sky: white,
      ground: new Color(token('--maru-oak-light')),
      shadow: token('--maru-oak-deep'),
    }
  }, [])

  return (
    <Canvas
      className="bagel-canvas"
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: 'none' }}
    >
      <CameraRig />
      <hemisphereLight args={[colors.sky, colors.ground, 0.55]} />
      <directionalLight position={[2.6, 4.2, 2.2]} intensity={2.3} color={colors.key} />
      <directionalLight position={[-3, 1.6, -2.4]} intensity={0.45} color={colors.sky} />
      <Optional>
        <Suspense fallback={null}>
          <Environment preset="apartment" environmentIntensity={0.35} />
        </Suspense>
      </Optional>

      <Bagel flavor={flavor} reducedMotion={reducedMotion} onSquish={onSquish} shadowColor={colors.shadow} />
    </Canvas>
  )
})
