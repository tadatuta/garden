import * as T from 'three'
import { Forms } from '../forms.js'
import { fb, color, clamp, randomSeed, TAU } from '../paint.js'
import { rings } from './sculpt.js'
import { terrainY } from './grove.js'
import { bank } from './descent.js'

// Use world coordinates, not the centre of an individual rock, for both
// the ground under the ridges and the washes of the three wings.
function washes(x, z) {
  const drift = x + 4.7 * fb(z * 0.053, x * 0.031)
  return [T.MathUtils.smoothstep(drift, -55, -23), T.MathUtils.smoothstep(drift, 20, 53)]
}

// The strip behind the gold rock is nearly level, with a few thin,
// cooler ridges broken by chalk-coloured strokes. Keep the transition
// outside the walking rectangle and stop it at the central panel.
function edenHorizon(x, z) {
  return T.MathUtils.smoothstep(-z, 62, 87) * (1 - T.MathUtils.smoothstep(x, -59, -37))
}

function ridgeWash(tint, x, y, z, layer) {
  const west = edenHorizon(x, z)
  if (!west) return tint
  // The near ridge on the left is bluer than the banks at the right.
  const blue = 1 - T.MathUtils.smoothstep(x, -91, -57)
  const paint = color([0x4b7675, 0x71948d, 0xa5b6a5][layer]).lerp(
    color(0x345d7b),
    blue * (0.63 - layer * 0.22)
  )
  const grain = fb(x * 0.16, z * 0.74 + y * 0.27)
  const streak = fb(x * 0.073, z * 1.19 + y * 3.27)
  const rim = T.MathUtils.smoothstep(y, 1.5, 5)
  paint.lerp(color(0xddd2a6), clamp(0.11 * rim + 0.21 * grain + 0.11 * streak))
  return tint.lerp(paint, west)
}

// Each range follows a rounded rectangle outside the walkable area.
// Its inner foot overlaps the terrain, both flanks meet on a rounded
// crest, and the last sector joins the first on the very same vertices.
export function ranges(w) {
  for (let layer = 0; layer < 3; layer++) {
    const m = new Forms(),
      n = 576,
      rows = 14
    const profiles = Array.from({ length: n }, (_, i) => {
      const a = (TAU * i) / n
      const dx = Math.sin(a),
        dz = -Math.cos(a)
      const radius = 1 / ((dx / 93) ** 8 + (dz / 109) ** 8) ** 0.125 + layer * 23
      const u = dx * radius,
        v = 20 + dz * radius
      const fold = fb(u * 0.045, v * 0.059)
      const shoulder = fb(u * 0.013 + layer * 3.1, v * 0.018)
      const raw =
        (13.4 + layer * 7 + 10.6 * shoulder + fold * 5.6 + 2.3 * fb(u * 0.183, v * 0.136)) *
        (1 - 0.57 * T.MathUtils.smoothstep(v, 56, 117))
      // Beyond the spires the central panel has a band of low blue hills.
      // Let the silhouettes of the city break the sky in the east.
      const backSky = T.MathUtils.smoothstep(-v, 45, 79)
      const west = (1 - T.MathUtils.smoothstep(u, -91, -53)) * (1 - T.MathUtils.smoothstep(v, -17, 19))
      const crest =
        (raw + backSky * (5.1 + raw * 0.31 + 1.32 * Math.cos(u * 0.116 + layer) - raw)) *
        (1 - 0.37 * west)
      const profile = []
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          broken = fb(u * 0.113 + t * 0.63, v * 0.163 + t * 0.87)
        const back = -15 + (31 + layer * 4) * t + fold * (2 + 4 * t) + t * broken * 2.7
        const h = (crest + 6) * t + 4 * t * (1 - t) * broken * 3.5
        const x = u + dx * back,
          z = v + dz * back
        const y = j === 0 && layer === 0 ? terrainY(w.ground, x, z) - 3 : bank(z) - 7 + h
        // At the northern edge the three long, shallow shoulders
        // overlap in projection. Leave the buried skirt untouched.
        const height = [4.6, 4.1, 3.46][layer] + 0.74 * shoulder + 0.54 * fold + 0.22 * broken
        const low = -7 + (height + 7) * t + 1.76 * t * (1 - t) * broken
        profile.push([x, j ? T.MathUtils.lerp(y, low, edenHorizon(x, z)) : y, z])
      }
      const [cx, cy, cz] = profile[rows]
      for (const [width, depth] of [
        [1.86, 0.079],
        [7.4, 0.47],
        [13.8, 1],
      ]) {
        const x = cx + width * dx,
          z = cz + width * dz
        profile.push([x, Math.min(cy - 0.33, cy + (bank(z) - 8 - cy) * depth), z])
      }
      return profile
    })
    rings(
      m,
      rows + 4,
      n,
      (j, a) => profiles[Math.round((a * n) / TAU)][j],
      (x, y, z) => {
        const height = clamp((y - bank(z)) / (18 + layer * 7))
        const [garden, rust] = washes(x, z)
        const grey = color([0x315d69, 0x548998, 0x88acba][layer]).lerp(
          color(0xc7d5c6),
          height ** 2 * 0.68
        )
        grey
          .lerp(color(0x3a7f79), 0.16 * (1 - garden))
          .lerp(color([0x493539, 0x604242, 0x8a5642][layer]), rust)
          .multiplyScalar(
            0.93 +
              0.18 * fb(0.45 * x + 0.15 * y, 0.28 * z) +
              0.12 * Math.cos(x * 0.46 + y * 0.18 + z * 0.48)
          )
        return ridgeWash(grey, x, y, z, layer)
      }
    )
    const o = m.mesh(w.paint)
    o.name = 'Дальний кряж'
    w.scene.add(o)
  }
}

export function spur(m, x, z, w, h, d, tilt = 0) {
  const r = randomSeed(Math.floor(x * 342351 - z * 27132))
  const q = r(0, 6.28),
    shape = r(),
    rise = clamp((-z - 66) * 0.027)
  const y0 = bank(z)
  // Vary a family of low saddles, rounded escarpments, and split needles.
  const accent = (h + 3.8) * (shape < 0.49 ? 0.68 : shape < 0.88 ? 1.04 : 1.39) * (1 + rise * 0.23)
  const behind = Math.max(
    T.MathUtils.smoothstep(-z, 40, 80),
    0.62 * (1 - T.MathUtils.smoothstep(z, -16, 66))
  )
  // The gold rock stands against sky. Roll the outer foothills down
  // into grass on its left without shifting their buried skirts.
  const west = (1 - T.MathUtils.smoothstep(x, -92, -56)) * (1 - T.MathUtils.smoothstep(z, -20, 7))
  const height = (accent + behind * (6.6 + 0.21 * accent - accent)) * (1 - 0.43 * west)
  const taper = behind * 0.28 + (1 - behind) * (shape < 0.49 ? 0.73 : shape < 0.88 ? 0.41 : 0.87)
  const cols = 28,
    rows = 16
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array((rows * cols + 2) * 3), 3)
  geo.setAttribute('position', p)
  const c = Math.cos(q),
    s = Math.sin(q)
  const groove = r(0.074, 0.23)
  // Broad, overlapping patches of low ground rather than a row of
  // domes behind the two spires. The outline varies with the original
  // position and breadth of each spur. Keep the caps closed.
  const hill = 7.13 + 0.09 * w + 0.76 * Math.sin(q) + 0.49 * fb(0.09 * x, 0.12 * z)
  function relief(px, pz, t, lift) {
    const y = Math.min(y0, bank(pz))
    const crest = T.MathUtils.lerp(height * lift, hill * (0.83 * t + 0.17 * lift), edenHorizon(px, pz))
    return y + (y0 - y) * t - 3.8 + crest
  }
  for (let i = 0; i < cols; i++) {
    const a = (i * Math.PI * 2) / cols,
      u = Math.cos(a),
      v = Math.sin(a)
    for (let j = 1; j <= rows; j++) {
      const t = 1 - j / rows,
        f = 1 - t ** 1.4
      const line = a + t * 0.28
      const strata = 0.038 * Math.sin(t * 19 + q + u) + 0.023 * Math.cos(t * 39 + v * 3 + q)
      const scallop =
        Math.sin(4 * line + q + t * 0.78) * groove +
        0.093 * Math.sin(9 * line + q) +
        0.056 * Math.cos(12 * line - q)
      const width = f ** taper * (0.91 + scallop + strata + 0.15 * Math.cos(2 * line + q))
      const cut = f ** 0.42 * (0.087 * Math.sin(2 * line + q) + 0.047 * Math.cos(5 * a))
      const lift = t * (1 + cut + 0.078 * f * Math.cos(13 * t + q + u))
      const px = x + w * (width * u + tilt * t + 0.16 * s * Math.sin(3.9 * t))
      const pz = z + d * (width * v + 0.22 * t * s + 0.11 * c * Math.sin(5 * t))
      p.setXYZ((j - 1) * cols + i, px, relief(px, pz, t, lift), pz)
    }
  }
  // Each summit and each buried cap is shared by the full fan.
  const index = []
  const peak = rows * cols,
    base = peak + 1
  const summitX = x + w * (tilt + 0.16 * s * Math.sin(3.9))
  const summitZ = z + d * (0.22 * s + 0.11 * c * Math.sin(5))
  p.setXYZ(peak, summitX, relief(summitX, summitZ, 1, 1), summitZ)
  p.setXYZ(base, x, -9, z)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i,
        b = a - i + ((i + 1) % cols)
      if (j === 0) index.push(peak, b, a)
      if (j + 1 < rows) index.push(a, b, a + cols, b, b + cols, a + cols)
      else index.push(a, b, base)
    }
  geo.setIndex(index)
  geo.computeVertexNormals()
  m.ink(geo, (u, y, v) => {
    const [garden, rust] = washes(u, v)
    const tint = color(0x2c656e).lerp(color(0x376381), garden).lerp(color(0x392c32), rust)
    tint.lerp(color(0x767c35), west * (1 - T.MathUtils.smoothstep(-v, 64, 97)))
    const chalk = color(0xa9c5bd).lerp(color(0xbb6850), rust)
    const t = (y - y0 + 3.8) / height
    const shell = fb(u * 0.19 + 0.03 * y, v * 0.38)
    const k = clamp((t - 0.49) * 1.22 + shell * 0.46)
    tint
      .lerp(chalk, k * 0.75)
      .multiplyScalar(
        0.87 + 0.16 * shell + 0.13 * Math.sin(q) + 0.091 * Math.sin(y * 1.79 + u * 0.34 + v * 0.49)
      )
    return ridgeWash(tint, u, y, v, 0)
  })
}
