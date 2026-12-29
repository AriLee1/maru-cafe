import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import type { FlavorLook, ToppingKind } from './flavors'
import { fbm, rng } from './noise'

type KindSpec = {
  geometry: () => BufferGeometry
  material: () => Material // food colors, not brand colors
  /** Instance scale per axis; y is along the surface normal. */
  size: (r: () => number) => [number, number, number]
  /** Where the center sits along the normal, as a share of its height (negative = sunk in). */
  lift: number
  /** Random lean away from lying flat, in radians (0 = flat on the dough). */
  tilt: number
  /** Tumble freely (salt crystals) instead of lying on the dough. */
  tumble?: boolean
  /** Only where the surface faces up at least this much (normal y)… */
  minUp: number
  /** …and this high up the bagel (0 = table, 1 = crown). */
  minHeight: number
}

/** An irregular lump (a dried berry): an icosphere pushed in and out by noise. */
function lump() {
  const g = new IcosahedronGeometry(1, 2)
  const p = g.getAttribute('position') as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = 1 + 0.28 * fbm(x * 1.7 + 3, y * 1.7, z * 1.7, 77)
    p.setXYZ(i, x * k, y * k, z * k)
  }
  g.computeVertexNormals()
  return g
}

const kinds: Record<ToppingKind, KindSpec> = {
  whiteSesame: {
    geometry: () => new SphereGeometry(1, 10, 6),
    material: () => new MeshStandardMaterial({ color: '#f3e5c3', roughness: 0.45 }),
    size: (r) => [0.042 + r() * 0.016, 0.011, 0.024 + r() * 0.006],
    lift: 0.2, // half sunk into the crust
    tilt: 0.35,
    minUp: 0.2,
    minHeight: 0.5,
  },
  blackSesame: {
    geometry: () => new SphereGeometry(1, 8, 6),
    material: () => new MeshStandardMaterial({ color: '#221c1a', roughness: 0.4 }),
    size: (r) => [0.03 + r() * 0.016, 0.012, 0.022 + r() * 0.008],
    lift: 0.25,
    tilt: 0.4,
    minUp: 0.25,
    minHeight: 0.55,
  },
  onion: {
    geometry: () => new DodecahedronGeometry(1, 0),
    material: () => new MeshStandardMaterial({ color: '#8a5223', roughness: 0.6 }),
    size: (r) => [0.07 + r() * 0.05, 0.012, 0.045 + r() * 0.035],
    lift: 0.3,
    tilt: 0.45,
    minUp: 0.3,
    minHeight: 0.58,
  },
  garlic: {
    geometry: () => new DodecahedronGeometry(1, 0),
    material: () => new MeshStandardMaterial({ color: '#e6cd8c', roughness: 0.55 }),
    size: (r) => [0.06 + r() * 0.035, 0.012, 0.04 + r() * 0.025],
    lift: 0.3,
    tilt: 0.45,
    minUp: 0.3,
    minHeight: 0.58,
  },
  salt: {
    geometry: () => new BoxGeometry(1, 1, 1),
    // coarse, translucent crystals
    material: () =>
      new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, transmission: 0.7, thickness: 0.03, ior: 1.54 }),
    size: (r) => {
      const s = 0.034 + r() * 0.026
      return [s, s * (0.75 + r() * 0.4), s * (0.75 + r() * 0.4)]
    },
    lift: 0.25,
    tilt: 0,
    tumble: true,
    minUp: 0.35,
    minHeight: 0.6,
  },
  blueberry: {
    geometry: lump,
    material: () => new MeshPhysicalMaterial({ color: '#2b1d3a', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    size: (r) => [0.07 + r() * 0.06, 0.022 + r() * 0.008, 0.05 + r() * 0.05],
    lift: -0.75, // baked into the dough: mostly under the crust, only a dark patch showing
    tilt: 0.25,
    minUp: 0,
    minHeight: 0.25,
  },
}

type Placed = {
  mesh: InstancedMesh
  anchor: Int32Array // vertex each piece sits on
  jitter: Float32Array // small slide along the surface, xyz
  scale: Float32Array // xyz
  spin: Float32Array // quaternion xyzw: lean + turn (or tumble), applied after aligning to the normal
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
const qt = new Quaternion()
const axis = new Vector3()

/**
 * Scatter toppings for a flavor over the top of the bagel. Each piece is anchored to a vertex
 * and follows that vertex's offset (and normal), so it rides along when the dough moves.
 */
export function scatterToppings(look: FlavorLook, restPositions: Float32Array, restNormals: Float32Array, seed: number) {
  const r = rng(seed ^ 0x5eed)
  const count = restPositions.length / 3
  const placed: Placed[] = []
  const used = new Uint8Array(count)
  let lo = Infinity, hi = -Infinity
  for (let i = 0; i < count; i++) {
    const y = restPositions[i * 3 + 1]
    if (y < lo) lo = y
    if (y > hi) hi = y
  }

  for (const [kind, howMany] of Object.entries(look.toppings) as [ToppingKind, number][]) {
    const spec = kinds[kind]
    // candidates: up-facing vertices high enough on the bagel, likelier the flatter they are
    const candidates: number[] = []
    for (let i = 0; i < count; i++) {
      const up = restNormals[i * 3 + 1]
      const h = (restPositions[i * 3 + 1] - lo) / (hi - lo)
      // skip the hole's wall (surface facing the axis): toppings stay on the crown
      const x = restPositions[i * 3], z = restPositions[i * 3 + 2]
      const inward = -(restNormals[i * 3] * x + restNormals[i * 3 + 2] * z) / (Math.hypot(x, z) || 1)
      if (inward > 0.4) continue
      if (up > spec.minUp && h > spec.minHeight && r() < 0.35 + 0.65 * Math.max(0, up)) candidates.push(i)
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
    const mesh = new InstancedMesh(spec.geometry(), spec.material(), total)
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
      const a = (r() - 0.5) * 0.04, b = (r() - 0.5) * 0.04
      piece.jitter.set([t1.x * a + t2.x * b, t1.y * a + t2.y * b, t1.z * a + t2.z * b], k * 3)
      piece.scale.set(spec.size(r), k * 3)
      if (spec.tumble) {
        qs.set(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize()
      } else {
        // random direction on the dough, leaning a little (seeds pressed in at odd angles)
        qs.setFromAxisAngle(UP, r() * Math.PI * 2)
        const lean = r() * Math.PI * 2
        axis.set(Math.cos(lean), 0, Math.sin(lean))
        qs.multiply(qt.setFromAxisAngle(axis, (r() - 0.5) * 2 * spec.tilt))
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
        ;(pl.mesh.material as Material).dispose()
        pl.mesh.dispose()
      }
    },
  }
}

export type Toppings = ReturnType<typeof scatterToppings>
