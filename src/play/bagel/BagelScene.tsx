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
    const dist = Math.max(1.75 / half, 2.25 / (half * aspect))
    cam.position.set(0, 0.62, 0.79).normalize().multiplyScalar(dist)
    cam.lookAt(0, -0.05, 0)
  }, [camera, size])
  return null
}

/** Reflections come from a local HDR (Poly Haven "Lebombo", CC0), not a CDN. */
const ENV_HDR = `${import.meta.env.BASE_URL}assets/bagel/lebombo_1k.hdr`

/** If the environment map can't load, keep the bagel and drop only the reflections. */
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
      <hemisphereLight args={[colors.sky, colors.ground, 0.32]} />
      {/* warm key from the upper left: one big highlight on the left of the crown */}
      <directionalLight position={[-3.4, 4.6, 2.6]} intensity={2.1} color={colors.key} />
      {/* faint rim from the opposite side */}
      <directionalLight position={[3.2, 1.4, -3.6]} intensity={0.6} color={colors.sky} />
      <Optional>
        <Suspense fallback={null}>
          <Environment files={ENV_HDR} environmentIntensity={0.45} environmentRotation={[0, 3.4, 0]} />
        </Suspense>
      </Optional>

      <Bagel flavor={flavor} reducedMotion={reducedMotion} onSquish={onSquish} shadowColor={colors.shadow} />
    </Canvas>
  )
})
