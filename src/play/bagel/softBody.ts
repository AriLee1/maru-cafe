import type { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { smoothstep } from './noise'

/** How chewy it feels. Default: two or three visible wobbles, then still. */
export type Chew = {
  stiffness: number // k: ω = √k ≈ 16 rad/s → ~2.6 wobbles a second
  damping: number // c = 2ζω; ζ ≈ 0.15 → each wobble ~40% of the last
}
export const CHEWY: Chew = { stiffness: 260, damping: 4.8 }
/** prefers-reduced-motion: settles almost without overshoot. */
export const CALM: Chew = { stiffness: 220, damping: 22 }

const PRESS_RADIUS = 0.42 // how wide the thumb dent is
const PRESS_DEPTH = 0.19
const BULGE = 0.025 // dough pushed aside rises in a ring around the dent
const PULL_RADIUS = 0.62
export const MAX_PULL = 0.5 // longest stretch (soft limit)
const SLEEP = 1e-4

export type Grip = {
  point: Vector3 // local, on the rest surface
  normal: Vector3 // local surface normal at the press
  pull: Vector3 // local stretch vector (already limited)
}

/**
 * Every vertex keeps its rest position and has its own offset and velocity,
 * driven toward a target offset by a spring-damper. While the dough is held,
 * the target is a dent (and a stretch, when pulled); after release it is zero,
 * so the dough wobbles back. Normals are recomputed only while something moves.
 */
export class SoftBody {
  readonly count: number
  private readonly rest: Float32Array
  private readonly restNormals: Float32Array
  readonly offset: Float32Array
  private readonly velocity: Float32Array
  private readonly target: Float32Array
  private readonly position: BufferAttribute
  private readonly normal: BufferAttribute
  private hasTarget = false
  /** True while any vertex is still moving (or held). */
  awake = false

  constructor(
    private readonly geometry: BufferGeometry,
    rest: Float32Array,
    restNormals: Float32Array,
  ) {
    this.rest = rest
    this.restNormals = restNormals
    this.count = rest.length / 3
    this.offset = new Float32Array(rest.length)
    this.velocity = new Float32Array(rest.length)
    this.target = new Float32Array(rest.length)
    this.position = geometry.getAttribute('position') as BufferAttribute
    this.normal = geometry.getAttribute('normal') as BufferAttribute
  }

  /** Rest position of vertex i into `out`. */
  restAt(i: number, out: Vector3) {
    return out.fromArray(this.rest, i * 3)
  }

  /** Set the target field for a held grip, or clear it with null. */
  setGrip(grip: Grip | null) {
    const t = this.target
    if (!grip) {
      if (this.hasTarget) t.fill(0)
      this.hasTarget = false
      return
    }
    this.hasTarget = true
    this.awake = true
    const { point: p, normal: n, pull } = grip
    // as the dough is pulled, the dent turns into a stretch
    const pullMix = Math.min(1, pull.length() / 0.18)
    const dent = PRESS_DEPTH * (1 - pullMix)
    const bulge = BULGE * (1 - pullMix)
    const r = this.rest
    for (let i = 0; i < this.count; i++) {
      const o = i * 3
      const dx = r[o] - p.x, dy = r[o + 1] - p.y, dz = r[o + 2] - p.z
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (d > PULL_RADIUS * 1.9) {
        t[o] = t[o + 1] = t[o + 2] = 0
        continue
      }
      // deepest in the middle, smoothstep falloff to the edge
      const w = 1 - smoothstep(0, PRESS_RADIUS, d)
      const ring = smoothstep(PRESS_RADIUS * 0.75, PRESS_RADIUS * 1.15, d) * (1 - smoothstep(PRESS_RADIUS * 1.15, PRESS_RADIUS * 1.9, d))
      const wp = 1 - smoothstep(0, PULL_RADIUS, d)
      const push = -dent * w + bulge * ring
      t[o] = n.x * push + pull.x * wp
      t[o + 1] = n.y * push + pull.y * wp
      t[o + 2] = n.z * push + pull.z * wp
    }
  }

  /** Advance the springs by dt seconds and write the deformed shape into the geometry. */
  step(dt: number, chew: Chew) {
    if (!this.awake) return false
    const { offset: x, velocity: v, target: t } = this
    const k = chew.stiffness, c = chew.damping
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))) // keep the integration stable
    const h = dt / steps
    let motion = 0
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < x.length; i++) {
        const a = k * (t[i] - x[i]) - c * v[i]
        v[i] += a * h
        x[i] += v[i] * h
      }
    }
    for (let i = 0; i < x.length; i++) {
      const m = Math.abs(v[i]) * 0.02 + Math.abs(t[i] - x[i])
      if (m > motion) motion = m
    }

    const pos = this.position.array as Float32Array
    if (motion < SLEEP && !this.hasTarget) {
      // settled: snap exactly back to rest and go to sleep
      x.fill(0)
      v.fill(0)
      pos.set(this.rest)
      ;(this.normal.array as Float32Array).set(this.restNormals)
      this.normal.needsUpdate = true
      this.position.needsUpdate = true
      this.awake = false
      return true
    }
    for (let i = 0; i < x.length; i++) pos[i] = this.rest[i] + x[i]
    this.position.needsUpdate = true
    this.geometry.computeVertexNormals() // only while moving
    return true
  }

  /** Jolt every vertex (used when the flavor changes, for a little pop). */
  kick(strength: number) {
    const n = this.restNormals
    for (let i = 0; i < this.velocity.length; i++) this.velocity[i] += n[i] * strength
    this.awake = true
  }
}

/** A 1-D spring for the whole-bagel squash & stretch. */
export class Spring {
  value = 0
  velocity = 0
  target = 0
  constructor(
    public stiffness: number,
    public damping: number,
  ) {}
  step(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
    const h = dt / steps
    for (let s = 0; s < steps; s++) {
      const a = this.stiffness * (this.target - this.value) - this.damping * this.velocity
      this.velocity += a * h
      this.value += this.velocity * h
    }
  }
  get resting() {
    return Math.abs(this.velocity) < 1e-4 && Math.abs(this.target - this.value) < 1e-4
  }
}
