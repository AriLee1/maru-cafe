import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DodecahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import type { FlavorLook, ToppingKind } from './flavors'
import { rng } from './noise'

type KindSpec = {
  geometry: () => BufferGeometry
  color: string // food colors, not brand colors
  roughness: number
  /** Instance scale range [min, max] per axis; y is along the surface normal. */
  size: (r: () => number) => [number, number, number]
  /** How far the center sits above (+) or inside (−) the surface, as a share of its height. */
  lift: number
  /** Tumble freely (salt crystals) instead of lying flat on the dough. */
  tumble?: boolean
  /** Only on fairly flat top crust (ny above this). */
  minUp: number
}

const kinds: Record<ToppingKind, KindSpec> = {
  whiteSesame: {
    geometry: () => new SphereGeometry(1, 10, 6),
    color: '#f1e2c0',
    roughness: 0.5,
    size: (r) => [0.026 + r() * 0.008, 0.007, 0.015 + r() * 0.004],
    lift: 0.45,
    minUp: 0.3,
  },
  blackSesame: {
    geometry: () => new SphereGeometry(1, 10, 6),
    color: '#2a2320',
    roughness: 0.42,
    size: (r) => [0.025 + r() * 0.008, 0.007, 0.014 + r() * 0.004],
    lift: 0.45,
    minUp: 0.3,
  },
  onion: {
    geometry: () => new DodecahedronGeometry(1, 0),
    color: '#7a4a1f',
    roughness: 0.75,
    size: (r) => [0.03 + r() * 0.02, 0.01, 0.02 + r() * 0.014],
    lift: 0.3,
    minUp: 0.35,
  },
  salt: {
    geometry: () => new BoxGeometry(1, 1, 1),
    color: '#fbf9f4',
    roughness: 0.18,
    size: (r) => {
      const s = 0.014 + r() * 0.012
      return [s, s * (0.8 + r() * 0.4), s * (0.8 + r() * 0.4)]
    },
    lift: 0.3,
    tumble: true,
    minUp: 0.4,
  },
  blueberry: {
    geometry: () => new SphereGeometry(1, 12, 8),
    color: '#3b2a48',
    roughness: 0.32,
    size: (r) => [0.034 + r() * 0.03, 0.016, 0.028 + r() * 0.02],
    lift: -0.25, // baked into the dough, just peeking out
    minUp: 0.15,
  },
}

type Placed = {
  mesh: InstancedMesh
  anchor: Int32Array // vertex each piece sits on
  jitter: Float32Array // small slide along the surface, xyz
  scale: Float32Array // xyz
  spin: Float32Array // quaternion xyzw: turn around the normal (or tumble)
  lift: number
}

const UP = new Vector3(0, 1, 0)
const m4 = new Matrix4()
const p = new Vector3()
const n = new Vector3()
const s = new Vector3()
const jv = new Vector3()
const q = new Quaternion()
const qs = new Quaternion()

/**
 * Scatter toppings for a flavor over the top crust. Each piece is anchored to a vertex
 * and follows that vertex's offset (and normal), so it rides along when the dough moves.
 */
export function scatterToppings(look: FlavorLook, restPositions: Float32Array, restNormals: Float32Array, seed: number) {
  const r = rng(seed ^ 0x5eed)
  const count = restPositions.length / 3
  const placed: Placed[] = []
  const used = new Uint8Array(count)

  for (const [kind, howMany] of Object.entries(look.toppings) as [ToppingKind, number][]) {
    const spec = kinds[kind]
    // candidates: top-facing vertices, more likely the flatter (more upward) they are
    const candidates: number[] = []
    for (let i = 0; i < count; i++) {
      const up = restNormals[i * 3 + 1]
      if (up > spec.minUp && r() < up) candidates.push(i)
    }
    // shuffle, then take the first unused ones
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
    }
    const chosen: number[] = []
    for (const c of candidates) {
      if (chosen.length >= howMany) break
      if (used[c]) continue
      used[c] = 1
      chosen.push(c)
    }

    const total = chosen.length
    const mesh = new InstancedMesh(spec.geometry(), new MeshStandardMaterial({ color: spec.color, roughness: spec.roughness }), total)
    mesh.frustumCulled = false
    const piece: Placed = {
      mesh,
      anchor: Int32Array.from(chosen),
      jitter: new Float32Array(total * 3),
      scale: new Float32Array(total * 3),
      spin: new Float32Array(total * 4),
      lift: spec.lift,
    }
    const t1 = new Vector3(), t2 = new Vector3()
    chosen.forEach((v, k) => {
      n.fromArray(restNormals, v * 3)
      // slide off the vertex a little so pieces don't line up on the mesh grid
      t1.set(1, 0, 0).cross(n)
      if (t1.lengthSq() < 1e-6) t1.set(0, 0, 1).cross(n)
      t1.normalize()
      t2.crossVectors(n, t1)
      const a = (r() - 0.5) * 0.045, b = (r() - 0.5) * 0.045
      piece.jitter.set([t1.x * a + t2.x * b, t1.y * a + t2.y * b, t1.z * a + t2.z * b], k * 3)
      piece.scale.set(spec.size(r), k * 3)
      if (spec.tumble) {
        qs.set(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize()
      } else {
        qs.setFromAxisAngle(UP, r() * Math.PI * 2)
      }
      piece.spin.set([qs.x, qs.y, qs.z, qs.w], k * 4)
    })
    placed.push(piece)
  }

  return {
    meshes: placed.map((pl) => pl.mesh),
    /** Re-seat every piece on the current (deformed) surface. */
    update(position: BufferAttribute, normal: BufferAttribute) {
      const pos = position.array as Float32Array
      const nor = normal.array as Float32Array
      for (const pl of placed) {
        const total = pl.anchor.length
        for (let k = 0; k < total; k++) {
          const v = pl.anchor[k] * 3
          n.set(nor[v], nor[v + 1], nor[v + 2]).normalize()
          s.fromArray(pl.scale, k * 3)
          p.set(pos[v], pos[v + 1], pos[v + 2])
            .add(jv.fromArray(pl.jitter, k * 3))
            .addScaledVector(n, s.y * pl.lift)
          q.setFromUnitVectors(UP, n).multiply(qs.fromArray(pl.spin, k * 4))
          pl.mesh.setMatrixAt(k, m4.compose(p, q, s))
        }
        pl.mesh.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      for (const pl of placed) {
        pl.mesh.geometry.dispose()
        ;(pl.mesh.material as MeshStandardMaterial).dispose()
        pl.mesh.dispose()
      }
    },
  }
}

export type Toppings = ReturnType<typeof scatterToppings>
