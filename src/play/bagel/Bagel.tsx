import { ContactShadows } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, Group, Mesh, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { lookFor } from './flavors'
import { buildBagel, makeDoughMaterial } from './geometry'
import { seedOf } from './noise'
import { CALM, CHEWY, type Grip, MAX_PULL, SoftBody, Spring } from './softBody'
import { scatterToppings } from './toppings'

type Props = {
  flavor: string
  reducedMotion: boolean
  onSquish: () => void
  /** Tint of the soft shadow under the bagel. */
  shadowColor: string
}

type Held = Grip & {
  /** Plane through the press point facing the camera: the pointer is projected onto it to pull. */
  plane: Plane
  start: Vector3 // world press point
}

/**
 * The chewy bagel. Press → a dent (and the whole bagel squashes a little);
 * drag → the dough stretches toward the pointer; let go → it wobbles back.
 * A fast swipe (or dragging off the bagel) spins it; idle, it turns very slowly.
 */
export function Bagel({ flavor, reducedMotion, onSquish, shadowColor }: Props) {
  const look = lookFor(flavor)
  const seed = seedOf(flavor)
  const built = useMemo(() => buildBagel(look, seed), [look, seed])
  const material = useMemo(() => makeDoughMaterial(look), [look])
  const body = useMemo(() => new SoftBody(built.geometry, built.rest, built.restNormals), [built])
  const toppings = useMemo(() => {
    const t = scatterToppings(look, built.rest, built.restNormals, seed)
    t.update(built.geometry.getAttribute('position') as BufferAttribute, built.geometry.getAttribute('normal') as BufferAttribute)
    return t
  }, [look, built, seed])

  useEffect(() => () => built.geometry.dispose(), [built])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => toppings.dispose(), [toppings])

  const spinRef = useRef<Group>(null)
  const squashRef = useRef<Group>(null)
  const meshRef = useRef<Mesh>(null)
  const motion = useRef({
    spin: 0.6,
    spinVel: 0,
    tilt: 0,
    tiltVel: 0,
    squash: new Spring(170, 4.5),
    held: null as Held | null,
    dragSpin: false,
  })

  // a little pop when a new flavor comes out
  useEffect(() => {
    motion.current.squash.velocity -= reducedMotion ? 0 : 1.6
    if (!reducedMotion) body.kick(0.35)
  }, [body, reducedMotion])

  const reducedRef = useRef(reducedMotion)
  reducedRef.current = reducedMotion
  const onSquishRef = useRef(onSquish)
  onSquishRef.current = onSquish

  const { gl, camera } = useThree()

  useEffect(() => {
    const el = gl.domElement
    const ray = new Raycaster()
    const ndc = new Vector2()
    const m = motion.current
    let active: number | null = null
    let last = { x: 0, y: 0, t: 0 }
    const vel = { x: 0, y: 0 } // px/s, smoothed

    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
    }

    const down = (e: PointerEvent) => {
      if (active !== null || !meshRef.current) return
      active = e.pointerId
      el.setPointerCapture(e.pointerId)
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
      vel.x = vel.y = 0
      aim(e)
      const hit = ray.intersectObject(meshRef.current, false)[0]
      if (hit?.face) {
        const mesh = meshRef.current
        const facing = camera.getWorldDirection(new Vector3()).negate()
        m.held = {
          point: mesh.worldToLocal(hit.point.clone()),
          normal: hit.face.normal.clone(),
          pull: new Vector3(),
          plane: new Plane().setFromNormalAndCoplanarPoint(facing, hit.point),
          start: hit.point.clone(),
        }
        body.setGrip(m.held)
        m.squash.target = reducedRef.current ? 0.03 : 0.08
        onSquishRef.current()
        if ('vibrate' in navigator) navigator.vibrate(10)
      } else {
        m.dragSpin = true
      }
    }

    const tmp = new Vector3()
    const move = (e: PointerEvent) => {
      if (e.pointerId !== active) return
      const dt = Math.max(1, e.timeStamp - last.t) / 1000
      const dx = e.clientX - last.x, dy = e.clientY - last.y
      vel.x += (dx / dt - vel.x) * 0.4
      vel.y += (dy / dt - vel.y) * 0.4
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp }

      if (m.held && meshRef.current) {
        aim(e)
        const q = ray.ray.intersectPlane(m.held.plane, tmp)
        if (!q) return
        const pulled = q.distanceTo(m.held.start) > 0.02 // ignore finger jitter
        const local = meshRef.current.worldToLocal(q.clone()).sub(m.held.point)
        const len = local.length()
        // rubber-band limit: grows freely at first, never past MAX_PULL
        if (pulled && len > 0) local.multiplyScalar((MAX_PULL * Math.tanh(len / MAX_PULL)) / len)
        if (pulled) m.held.pull.copy(local)
        else m.held.pull.set(0, 0, 0)
        body.setGrip(m.held)
      } else if (m.dragSpin) {
        m.spin += dx * 0.008
        m.tilt = Math.max(-0.5, Math.min(0.5, m.tilt + dy * 0.004))
        m.spinVel = 0
        m.tiltVel = 0
      }
    }

    const up = (e: PointerEvent) => {
      if (e.pointerId !== active) return
      active = null
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      if (e.timeStamp - last.t > 90) vel.x = vel.y = 0 // stopped before letting go
      // a fast swipe hands its speed to the spin
      const fast = Math.hypot(vel.x, vel.y) > 450
      if (fast || m.dragSpin) {
        const k = reducedRef.current ? 1.5 : 3.2
        m.spinVel += (vel.x / el.clientWidth) * k
        m.tiltVel += (vel.y / el.clientHeight) * (k * 0.6)
      }
      if (m.held) {
        body.setGrip(null)
        m.squash.target = 0
        m.held = null
      }
      m.dragSpin = false
    }

    const noMenu = (e: Event) => e.preventDefault() // long-press on mobile
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('contextmenu', noMenu)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('contextmenu', noMenu)
      if (m.held) body.setGrip(null)
      m.held = null
      m.dragSpin = false
    }
  }, [gl, camera, body])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    const m = motion.current
    const reduced = reducedRef.current
    const idle = reduced ? 0 : 0.12 // rad/s: a very slow turn when left alone

    if (m.held) {
      m.spinVel *= Math.exp(-10 * dt) // you're holding it
    } else if (!m.dragSpin) {
      m.spinVel = idle + (m.spinVel - idle) * Math.exp(-(reduced ? 3 : 1.1) * dt) // inertia, then back to idle
    }
    m.spin += m.spinVel * dt
    if (!m.dragSpin) {
      m.tiltVel += (-30 * m.tilt - (reduced ? 14 : 6) * m.tiltVel) * dt
      m.tilt = Math.max(-0.6, Math.min(0.6, m.tilt + m.tiltVel * dt))
    }
    spinRef.current?.rotation.set(m.tilt, m.spin, 0)

    m.squash.damping = reduced ? 20 : 4.5
    m.squash.step(dt)
    const sq = m.squash.value
    squashRef.current?.scale.set(1 + sq * 0.45, 1 - sq, 1 + sq * 0.45)

    if (body.step(dt, reduced ? CALM : CHEWY)) {
      toppings.update(built.geometry.getAttribute('position') as BufferAttribute, built.geometry.getAttribute('normal') as BufferAttribute)
    }
  })

  return (
    <>
      <group ref={spinRef}>
        {/* squash & stretch about the bottom, so it presses into the table */}
        <group ref={squashRef} position={[0, built.bottomY, 0]}>
          <group position={[0, -built.bottomY, 0]}>
            <mesh ref={meshRef} geometry={built.geometry} material={material} />
            {toppings.meshes.map((mesh) => (
              <primitive key={mesh.uuid} object={mesh} />
            ))}
          </group>
        </group>
      </group>
      <ContactShadows
        position={[0, built.bottomY - 0.004, 0]}
        scale={5}
        opacity={0.42}
        blur={2.6}
        far={1.2}
        resolution={512}
        color={shadowColor}
      />
    </>
  )
}
