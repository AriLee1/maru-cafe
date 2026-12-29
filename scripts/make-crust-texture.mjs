// Generates public/assets/bagel/crust.png: a seamless, grayscale bump texture for the bagel crust
// (fine dough grain + a few tiny blisters). Pure Node, no dependencies.
//   node scripts/make-crust-texture.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

const SIZE = 512
const OUT = new URL('../public/assets/bagel/crust.png', import.meta.url)

function hash(x, y, seed) {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ seed
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
const fade = (t) => t * t * (3 - 2 * t)
const mod = (a, n) => ((a % n) + n) % n

/** Value noise that wraps every `period` lattice cells, so the texture tiles seamlessly. */
function tileNoise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const tx = fade(x - xi), ty = fade(y - yi)
  const c = (dx, dy) => hash(mod(xi + dx, period), mod(yi + dy, period), seed)
  const a = c(0, 0) + (c(1, 0) - c(0, 0)) * tx
  const b = c(0, 1) + (c(1, 1) - c(0, 1)) * tx
  return a + (b - a) * ty
}

const px = new Float32Array(SIZE * SIZE)
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const u = x / SIZE, v = y / SIZE
    let h = 0, amp = 0.5, total = 0
    for (const [period, seed] of [[8, 1], [16, 2], [32, 3], [64, 4]]) {
      h += tileNoise(u * period, v * period, period, seed) * amp
      total += amp
      amp *= 0.55
    }
    px[y * SIZE + x] = h / total
  }
}

// a few tiny blisters (baked air bubbles), wrapped at the edges
let s = 12345
const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
for (let i = 0; i < 140; i++) {
  const cx = rand() * SIZE, cy = rand() * SIZE, r = 2 + rand() * 5, lift = 0.12 + rand() * 0.18
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      const d = Math.hypot(dx, dy) / r
      if (d >= 1) continue
      const k = mod(Math.round(cy + dy), SIZE) * SIZE + mod(Math.round(cx + dx), SIZE)
      px[k] += lift * (1 - d * d) ** 2
    }
  }
}

let lo = Infinity, hi = -Infinity
for (const v of px) { if (v < lo) lo = v; if (v > hi) hi = v }

// 8-bit grayscale PNG: each row is a 0 (no filter) byte + SIZE pixels
const raw = Buffer.alloc(SIZE * (SIZE + 1))
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE + 1)] = 0
  for (let x = 0; x < SIZE; x++) raw[y * (SIZE + 1) + 1 + x] = Math.round(((px[y * SIZE + x] - lo) / (hi - lo)) * 255)
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 0 // grayscale
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(OUT, png)
console.log(`wrote ${OUT.pathname} (${(png.length / 1024).toFixed(0)} KB)`)
