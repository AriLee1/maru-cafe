import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshPhysicalMaterial,
  MirroredRepeatWrapping,
  NoColorSpace,
  Sphere,
  type Texture,
  TextureLoader,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { FlavorLook } from './flavors'
import { fbm, rng, smoothstep } from './noise'

// A New York bagel: plump and tall, a small hole that sinks in like a navel.
const RING = 0.95 // center of the hole → middle of the dough
const OUTER = 0.63 // dough half-width toward the outside
const INNER = 0.6 // …and toward the hole: hole radius ≈ 0.35, ~1/4.5 of the outer diameter
const CENTER_Y = 0.36 // widest point, low on the side (~25% up): a dome, not a puck
const DOME = 1.06 // top of the dome above that: height ≈ 1.42 ≈ 45% of the ~3.16 diameter
const BELLY = 0.46 // below it, flattened onto the table
const NAVEL = 0.16 // how far the inner shoulder sinks toward the hole (the funnel)
const RING_SEGMENTS = 180
const TUBE_SEGMENTS = 72

export type BuiltBagel = {
  geometry: BufferGeometry
  /** Rest shape, xyz per vertex. */
  rest: Float32Array
  restNormals: Float32Array
  /** Lowest point of the rest shape (where it sits on the table). */
  bottomY: number
}

/** Soft maximum: like max(a, b) with a rounded corner of size k (a flat bottom with soft edges). */
const smax = (a: number, b: number, k: number) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2
/** 0 → 1 → 0 across s = 0…1, so the two seam rows get identical UVs and can be welded. */
const fold = (s: number) => 1 - Math.abs(2 * s - 1)

/**
 * The bagel from a high-resolution TorusGeometry (Y up): a near-half-dome cross-section with a
 * flat bottom, a small hole whose rim rolls down into it, and low-frequency unevenness (one side
 * a little plumper, the outline not quite round). Vertex colors run from an amber crown to pale
 * cream on the lower sides, palest inside the hole; `aGloss` fades the shine out near the bottom.
 */
export function buildBagel(look: FlavorLook, seed: number): BuiltBagel {
  const torus = new TorusGeometry(1, 0.5, TUBE_SEGMENTS, RING_SEGMENTS)
  const pos = torus.getAttribute('position') as BufferAttribute
  const uv = torus.getAttribute('uv') as BufferAttribute
  const r = rng(seed)
  const ph = Array.from({ length: 6 }, () => r() * Math.PI * 2)

  for (let j = 0; j <= TUBE_SEGMENTS; j++) {
    for (let i = 0; i <= RING_SEGMENTS; i++) {
      const idx = j * (RING_SEGMENTS + 1) + i
      // seam vertices get exactly the same angles (and UVs), so they weld cleanly below
      const u = ((i % RING_SEGMENTS) / RING_SEGMENTS) * Math.PI * 2
      const v = ((j % TUBE_SEGMENTS) / TUBE_SEGMENTS) * Math.PI * 2

      // no perfect symmetry: a slightly squashed outline, one side plumper and taller
      const ring = RING * (1 + 0.022 * Math.sin(2 * u + ph[0]) + 0.012 * Math.sin(3 * u + ph[1]))
      const plump = 1 + 0.05 * Math.sin(u + ph[2]) + 0.025 * Math.sin(2 * u + ph[3])
      const tall = 1 + 0.045 * Math.sin(u + ph[4]) + 0.02 * Math.sin(3 * u + ph[5])

      const cv = Math.cos(v), sv = Math.sin(v)
      const px = Math.sign(cv) * Math.abs(cv) ** (cv >= 0 ? 1 : 0.9) // round outside, a little fuller at the hole
      const width = (px >= 0 ? OUTER : INNER) * plump
      let y: number
      if (sv >= 0) {
        y = CENTER_Y + DOME * tall * plump * sv ** 0.9 // round, puffed-up dome
        // the inner shoulder sinks toward the hole: a soft funnel, like a navel
        const inward = Math.max(0, -cv)
        y -= NAVEL * inward ** 1.6 * sv ** 0.6
      } else {
        y = CENTER_Y - BELLY * (-sv) ** 0.9
      }
      y = smax(y, 0, 0.14) // flat bottom with softly rounded edges
      const rr = ring + px * width
      pos.setXYZ(idx, rr * Math.cos(u), y, -rr * Math.sin(u))
      uv.setXY(idx, fold(i / RING_SEGMENTS) * 7, fold(j / TUBE_SEGMENTS) * 4)
    }
  }

  torus.deleteAttribute('normal')
  const geometry = mergeVertices(torus) // weld the seams so normals stay smooth across them
  torus.dispose()
  geometry.computeVertexNormals()

  // surface bumps along the normal: mostly low-frequency (an uneven, hand-shaped bagel),
  // only a whisper of fine detail — the crust reads as smooth and glossy
  const p = geometry.getAttribute('position') as BufferAttribute
  const n = geometry.getAttribute('normal') as BufferAttribute
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k)
    const flatBottom = 1 - smoothstep(0.7, 0.95, -n.getY(k)) // keep the bottom flat on the table
    const d = (0.03 * fbm(x * 0.9, y * 0.9, z * 0.9, seed) + 0.007 * fbm(x * 3, y * 3, z * 3, seed + 5) + 0.0015 * fbm(x * 11, y * 11, z * 11, seed + 9)) * flatBottom
    p.setXYZ(k, x + n.getX(k) * d, y + n.getY(k) * d, z + n.getZ(k) * d)
  }
  geometry.computeVertexNormals()

  // center it vertically
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  geometry.translate(0, -(min.y + max.y) / 2, 0)
  const height = max.y - min.y
  const bottom = -height / 2

  // colors: amber crown → cream lower sides; palest inside the hole; barely any mottling
  const amber = new Color(look.top) // hex is sRGB; Color stores linear
  const cream = new Color(look.side)
  const holeCream = new Color(look.side).lerp(new Color('#fff6e4'), 0.15)
  const streak = look.streak ? new Color(look.streak) : null
  const colors = new Float32Array(p.count * 3)
  const gloss = new Float32Array(p.count)
  const c = new Color()
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k)
    const h = (y - bottom) / height // 0 at the table, 1 at the crown
    const rho = Math.hypot(x, z) || 1
    const inward = -(n.getX(k) * x + n.getZ(k) * z) / rho // > 0 on the hole's wall
    const inHole = smoothstep(0.15, 0.7, inward) * (1 - smoothstep(0.6, 0.85, h))
    let crust = smoothstep(0.22, 0.88, h) * smoothstep(-0.4, 0.45, n.getY(k))
    crust *= 0.95 + 0.1 * fbm(x * 1.8, y * 1.8, z * 1.8, seed + 31) // very faint unevenness
    crust *= 1 - 0.75 * inHole
    c.copy(cream).lerp(amber, Math.min(1, Math.max(0, crust))).lerp(holeCream, 0.45 * inHole)
    if (streak) {
      // fruit swirled through the dough: soft purple streaks, stretched around the ring
      const a = Math.atan2(z, x)
      const m = fbm(Math.cos(a) * 3.2, y * 4.5, Math.sin(a) * 3.2 + Math.hypot(x, z) * 2.5, seed + 41)
      c.lerp(streak, 0.55 * smoothstep(0.18, 0.5, m))
    }
    colors.set([c.r, c.g, c.b], k * 3)
    gloss[k] = smoothstep(0.06, 0.32, h) // the bottom that sat on the tray is matte
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setAttribute('aGloss', new BufferAttribute(gloss, 1))

  const rest = Float32Array.from(p.array as Float32Array)
  const restNormals = Float32Array.from(n.array as Float32Array)
  // generous bounds: the dough stretches, and raycasts must still find it
  geometry.boundingBox = new Box3(new Vector3(-2.6, -1.6, -2.6), new Vector3(2.6, 1.6, 2.6))
  geometry.boundingSphere = new Sphere(new Vector3(), 3.2)
  return { geometry, rest, restNormals, bottomY: bottom }
}

let crustTexture: Texture | null = null
/** The crust bump texture (public/assets/bagel/crust.png), loaded once and shared. */
function crust() {
  if (!crustTexture) {
    crustTexture = new TextureLoader().load(`${import.meta.env.BASE_URL}assets/bagel/crust.png`)
    crustTexture.wrapS = crustTexture.wrapT = MirroredRepeatWrapping // no visible tile seams
    crustTexture.colorSpace = NoColorSpace // height data, not color
    crustTexture.anisotropy = 4
  }
  return crustTexture
}

/**
 * Glossy dough: roughness 0.35 with a strong, tight clearcoat (big crisp highlights on the crown),
 * a barely-there crust bump, and a matte bottom (roughness ~0.6, no clearcoat) via `aGloss`.
 */
export function makeDoughMaterial(look: FlavorLook) {
  const m = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.35,
    clearcoat: look.gloss,
    clearcoatRoughness: 0.12,
    bumpMap: crust(),
    bumpScale: 0.35,
  })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGloss;\nvarying float vGloss;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGloss;')
      .replace(
        '#include <lights_physical_fragment>',
        [
          '#include <lights_physical_fragment>',
          'material.roughness = mix(0.6, material.roughness, vGloss);',
          '#ifdef USE_CLEARCOAT',
          '  material.clearcoat *= vGloss;',
          '#endif',
        ].join('\n'),
      )
  }
  m.customProgramCacheKey = () => 'maru-dough-gloss-v2'
  return m
}
