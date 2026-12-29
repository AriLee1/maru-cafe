import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  MeshPhysicalMaterial,
  Sphere,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { FlavorLook } from './flavors'
import { fbm, rng, smoothstep } from './noise'

const RING = 1 // radius of the ring (center of the hole to the middle of the dough)
const TUBE = 0.56 // radius of the dough tube (a bagel's hole is small: ~0.3 of its width)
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

/**
 * A bagel from a high-resolution TorusGeometry (Y up), reshaped to look baked:
 * flattened top and bottom (the bottom more, it sat on the tray), a plump cross-section,
 * an uneven ring and tube, and noise bumps on the surface. Vertex colors go from a golden
 * crust on top to pale cream on the sides and bottom; `aGloss` marks the top crust for clearcoat.
 */
export function buildBagel(look: FlavorLook, seed: number): BuiltBagel {
  const torus = new TorusGeometry(RING, TUBE, TUBE_SEGMENTS, RING_SEGMENTS)
  const pos = torus.getAttribute('position') as BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const gloss = new Float32Array(pos.count)
  const crust = new Color(look.top) // hex is sRGB; Color stores linear
  const cream = new Color(look.side)
  const c = new Color()
  const r = rng(seed)
  const ph = Array.from({ length: 6 }, () => r() * Math.PI * 2)

  for (let j = 0; j <= TUBE_SEGMENTS; j++) {
    for (let i = 0; i <= RING_SEGMENTS; i++) {
      const idx = j * (RING_SEGMENTS + 1) + i
      // seam vertices get exactly the same angles, so they merge cleanly below
      const u = ((i % RING_SEGMENTS) / RING_SEGMENTS) * Math.PI * 2
      const v = ((j % TUBE_SEGMENTS) / TUBE_SEGMENTS) * Math.PI * 2

      // no perfect symmetry: a slightly oval ring, a tube that swells and thins
      const ring = RING * (1 + 0.025 * Math.sin(u + ph[0]) + 0.012 * Math.sin(2 * u + ph[1]))
      const tube = TUBE * (1 + 0.06 * Math.sin(2 * u + ph[2]) + 0.035 * Math.sin(3 * u + ph[3]) + 0.018 * Math.sin(5 * u + ph[4]))

      // plump cross-section (superellipse) instead of a perfect circle
      const cv = Math.cos(v), sv = Math.sin(v)
      const px = Math.sign(cv) * Math.abs(cv) ** 0.8
      const py = Math.sign(sv) * Math.abs(sv) ** 0.8
      const squashY = py >= 0 ? 0.68 : 0.5 // pressed flat, bottom flatter
      const inner = px >= 0 ? 1 : 0.86 // the hole side is a little tighter
      const rr = ring + px * tube * inner
      let x = rr * Math.cos(u)
      let y = py * tube * squashY
      let z = -rr * Math.sin(u)

      // approximate outward normal of the squashed cross-section
      let nx = cv, ny = sv / squashY
      const nl = Math.hypot(nx, ny)
      nx /= nl
      ny /= nl
      const wx = nx * Math.cos(u), wz = -nx * Math.sin(u)

      // bumpy surface along the normal
      const bump = 0.02 * fbm(x * 3.2, y * 3.2, z * 3.2, seed) + 0.006 * fbm(x * 12, y * 12, z * 12, seed + 11)
      x += wx * bump
      y += ny * bump
      z += wz * bump
      pos.setXYZ(idx, x, y, z)

      // crust on top, cream on the sides and bottom, with uneven browning
      const brown = smoothstep(-0.1, 0.8, ny) * (0.82 + 0.3 * fbm(x * 2.2 + 9, y * 2.2, z * 2.2, seed + 23))
      c.copy(cream).lerp(crust, Math.min(1, Math.max(0, brown)))
      colors.set([c.r, c.g, c.b], idx * 3)
      gloss[idx] = smoothstep(0.15, 0.75, ny)
    }
  }

  torus.deleteAttribute('normal')
  torus.deleteAttribute('uv')
  torus.setAttribute('color', new BufferAttribute(colors, 3))
  torus.setAttribute('aGloss', new BufferAttribute(gloss, 1))
  const geometry = mergeVertices(torus) // weld the seams so normals stay smooth across them
  torus.dispose()
  geometry.computeVertexNormals()

  const rest = Float32Array.from(geometry.getAttribute('position').array as Float32Array)
  const restNormals = Float32Array.from(geometry.getAttribute('normal').array as Float32Array)
  geometry.computeBoundingBox()
  const bottomY = geometry.boundingBox!.min.y
  // generous bounds: the dough stretches, and raycasts must still find it
  geometry.boundingBox = new Box3(new Vector3(-2.2, -1.4, -2.2), new Vector3(2.2, 1.4, 2.2))
  geometry.boundingSphere = new Sphere(new Vector3(), 2.6)
  return { geometry, rest, restNormals, bottomY }
}

/**
 * MeshPhysicalMaterial for the dough: roughness 0.55, clearcoat only on the top crust
 * (scaled per vertex by `aGloss`).
 */
export function makeDoughMaterial(look: FlavorLook) {
  const m = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.55,
    clearcoat: look.gloss,
    clearcoatRoughness: look.gloss > 0.5 ? 0.2 : 0.42,
    sheen: 0.2, // a soft, floury rim
    sheenColor: new Color(look.side),
    sheenRoughness: 0.8,
  })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGloss;\nvarying float vGloss;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGloss;')
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= vGloss;\n#endif',
      )
  }
  m.customProgramCacheKey = () => 'maru-dough-gloss'
  return m
}
