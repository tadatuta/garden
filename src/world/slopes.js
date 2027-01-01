import { grazingGround } from './pasture.js'
import * as T from 'three'
import { Forms } from '../forms.js'
import { color, fb, TAU, randomSeed } from '../paint.js'
import { Leaves, terrainY } from './grove.js'
import { rings } from './sculpt.js'

// These clumps remain legible beyond the near meadow. An individual plant
// is small, so its silhouette and colours matter more than its tessellation.
const species = [
  'Орешник',
  'Цветущий вереск',
  'Папоротник',
  'Охристые метёлки',
  'Лазоревые цветы',
  'Можжевельник',
  'Сухой терновник',
]
function plant(type) {
  const r = randomSeed(3764 + type * 71)
  const f = new Forms(),
    leaves = new Leaves()
  const sparse = type === 6,
    shrub = type === 0 || type === 1 || type === 5
  if (shrub) {
    const spire = type === 5
    const tint = color([0x567032, 0x788034, 0, 0, 0, 0x335740][type])
    for (let j = 0; j < (spire ? 3 : 5); j++) {
      const angle = j * 2.4,
        dist = spire ? 0.14 : j === 0 ? 0 : 0.328
      const x = Math.cos(angle) * dist,
        z = Math.sin(angle) * dist
      const h = spire ? 0.55 + 0.074 * j : r(0.33, 0.57),
        rad = spire ? 0.244 : 0.361
      const edge = (a, t) => {
        const width =
          rad *
          (1 - t * t) ** 0.51 *
          (1 + 0.19 * Math.sin(3 * a + j + t * 2) + 0.13 * Math.cos(7 * a - j)) *
          (spire ? 1 - 0.47 * t : 1)
        return [x + Math.cos(a) * width, h + t * h * 1.05, z + Math.sin(a) * width]
      }
      // Tie even the downslope lobes to the common, buried root.
      f.rod([0, -0.119, 0], [x, h, z], 0.046, 0.026, type === 5 ? 0x473923 : 0x655723, 5)
      rings(
        f,
        5,
        7,
        (i, a) => edge(a, i / 2 - 1),
        (x, y) => tint.clone().multiplyScalar(0.55 + y * 0.353 + r(-0.109, 0.143))
      )
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4 + angle,
          t = r(-0.349, 0.981)
        const p = edge(a, t)
        const shade =
          type === 1 && k % 3 === 0
            ? color(k === 3 ? 0xffc89b : 0xbd6859)
            : tint.clone().multiplyScalar(1.13 + t * 0.35)
        leaves.leaf(...p, a, 0.16, 0.066, 0.082 + t * 0.176, shade, 0.045, 0.047)
        leaves.leaf(...p, a + 0.972, 0.13, 0.054, t * 0.14, shade, 0.041, 0.04)
      }
    }
  } else if (type === 2) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        h = r(0.36, 0.85),
        u = Math.cos(a),
        v = Math.sin(a)
      leaves.leaf(0, -0.059, 0, a, 0.751, 0.025, h, color(0x80902f), 0.267, 0.046)
      for (let k = 1; k <= 6; k++) {
        const t = k / 7,
          // Interpolate the two segments of the actual midrib, including
          // the wind weights of the centre vertex and the tip.
          mid = Math.min(t / 0.48, (1 - t) / 0.52),
          y = -0.059 + t * h + (0.267 + 0.025 * 0.44) * mid,
          flex = 0.046 * (mid * 0.48 ** 2 + Math.max(0, (t - 0.48) / 0.52))
        for (const d of [-1, 1])
          leaves.leaf(
            0.751 * t * u,
            y,
            0.751 * t * v,
            a + d * 1.14,
            0.26 - 0.178 * t,
            0.045,
            0.087,
            d < 0 ? color(0x607936) : color(0x86973a).multiplyScalar(0.61 + 0.48 * t),
            0.036,
            0.038,
            flex
          )
      }
    }
  } else {
    const dry = type === 3 || sparse,
      stem = dry ? 0x856332 : 0x667330
    for (let i = 0; i < (sparse ? 5 : 3); i++) {
      const a = i * 2.395,
        x = 0.304 * Math.cos(a),
        z = 0.304 * Math.sin(a),
        h = r(0.713, 1.224)
      f.rod([0, -0.13, 0], [x, h, z], sparse ? 0.049 : 0.016, 0.007, stem, 5)
      const stalkY = (t) => -0.13 + t * (h + 0.13)
      if (sparse) {
        f.rod(
          [x * 0.55, stalkY(0.55), z * 0.55],
          [x + 0.233, h * 0.89, z - 0.109],
          0.024,
          0.003,
          0x633820,
          5
        )
        f.rod(
          [x * 0.261, stalkY(0.261), z * 0.261],
          [x - 0.205, h * 0.762, z + 0.185],
          0.031,
          0.002,
          0x482d21,
          5
        )
      } else {
        for (let j = 0; j < 6; j++) {
          const t = 0.41 + j * 0.092
          leaves.leaf(
            t * x,
            stalkY(t),
            t * z,
            a + j * 2.4,
            dry ? 0.134 : 0.107,
            dry ? 0.028 : 0.067,
            dry ? 0.22 : 0.087,
            color(dry ? 0xe1bb62 : j % 2 ? 0x6172a9 : 0xbba9db),
            0.043,
            0.014
          )
        }
        for (let j = 0; j < 4; j++)
          leaves.leaf(
            0,
            -0.036,
            0,
            a + j * 0.638,
            0.338,
            0.058,
            r(0.279, 0.62),
            color(dry ? 0x918632 : 0x496435),
            0.111,
            0.073
          )
      }
    }
  }
  leaves.mesh(f)
  return f.mesh().geometry
}

// Stand densities follow the slope and local moisture. Leave clearings
// around grazing animals, at the viewing points and down the central descent.
export function slopes(w) {
  const r = randomSeed(517396)
  const plots = species.map(() => [])
  const occupied = grazingGround(w)
  w.shrubs = []
  for (let j = 0; j < 1308; j++) {
    const x = r(-84, 84),
      z = r(-74, 106)
    const rear = z < -40,
      bank = Math.abs(x) > 69,
      descent = z > 52
    const orchard = x < -38 && z > 1 && z < 24
    const mound = (x < -12 && x > -33 && z > -9 && z < 3) || (z > 13 && z < 21 && x < -18 && x > -36)
    const field = fb(x * 0.156, z * 0.182)
    if (!rear && !bank && !descent && !orchard && !mound && field < 0.431) continue
    if (field < -0.304) continue
    const ash = x > 36
    if (ash && r() < 0.57) continue
    const woody = rear || bank || descent
    const k = ash
      ? 6
      : r() < 0.48
        ? woody && r() < 0.29
          ? 5
          : r() < 0.64
            ? 0
            : 1
        : r() < 0.45
          ? 2
          : r() < 0.62
            ? 3
            : 4
    const base = r(0.372, 1.115) * (woody ? 1.24 : orchard ? 0.714 : 0.39) * (ash ? 0.65 : 1)
    const n = ash ? 3 : Math.floor(r(3, 10))
    const angle = r(0, TAU)
    for (let i = 0; i < n; i++) {
      const across = r(-0.959, 0.943),
        along = r(-3.26, 3.26)
      const u = x + Math.cos(angle) * along - Math.sin(angle) * across,
        v = z + Math.sin(angle) * along + Math.cos(angle) * across
      if (Math.abs(u) < (v > 48 ? 3.36 : 1.67) || Math.abs(v - 50) < 1.97) continue
      if (u < -46 && u > -67 && v > 23 && v < 40) continue
      const y = terrainY(w.ground, u, v)
      if (y < 0.219) continue
      const outside = Math.abs(u) > 73.84 || v < -59
      const size = base * r(0.471, 1.077) * (outside ? 2.13 : 1)
      if (
        !outside &&
        w.blocks.some(([a, b, radius]) => (a - u) ** 2 + (b - v) ** 2 < (radius + 0.593 * size) ** 2)
      )
        continue
      const yaw = r(0, TAU)
      // Include splayed fronds and their full wind excursion. Save this
      // radius in case paths are rebuilt after the plots were planted.
      const radius = 1.07 * size
      if (occupied(u, v, radius)) continue
      if (!outside) w.shrubs.push({ x: u, z: v, r: radius })
      plots[k].push([u, y - size * 0.043, v, size, yaw])
    }
  }
  // Broken banks of hazel below Eden's pool, between the palace
  // streams and along the two sides of the riding oval. Fill only
  // the gaps left between mature trees and the reserved animal paths.
  const hedge = randomSeed(91481)
  for (const [x, z, end, dz, size] of [
    [-67, 1.3, -56, 1.8, 1.19],
    [-53, 3, -40, -2.6, 1.31],
    [-33, -29.9, -15, 0.49, 1.23],
    [9, -29.9, 31, -1.14, 1.09],
    [-12, 0.77, -3, -0.94, 0.93],
    [3, -0.34, 23, -2.38, 1.14],
    [-18, -46, -11, -5, 1.25],
    [11, -49, 20, 6, 1.25],
  ]) {
    const n = Math.ceil((end - x) / 0.63)
    for (let i = 0; i < n; i++) {
      const t = i / n
      const u = x + (end - x) * t + hedge(-0.21, 0.21)
      const v = z + dz * t + 0.42 * Math.sin(t * 7) + hedge(-0.37, 0.37)
      const scale = size * hedge(0.63, 1.17) * (0.89 + 0.17 * Math.sin(16 * t))
      const radius = 1.07 * scale
      const y = terrainY(w.ground, u, v)
      if (y < 0.24 || occupied(u, v, radius)) continue
      if (w.blocks.some(([a, b, s]) => (a - u) ** 2 + (b - v) ** 2 < (s + radius) ** 2)) continue
      const type = hedge() < 0.14 ? 1 : 0
      w.shrubs.push({ x: u, z: v, r: radius })
      plots[type].push([u, y - scale * 0.043, v, scale, hedge(0, TAU)])
    }
  }
  const group = new T.Group()
  group.name = 'Растительность склонов'
  const pose = new T.Object3D()
  for (const [type, list] of plots.entries()) {
    if (!list.length) continue
    const patch = new T.InstancedMesh(plant(type), w.hillPaint, list.length)
    patch.name = species[type]
    patch.userData.species = type
    list.forEach(([x, y, z, s, a], i) => {
      pose.rotation.y = a
      pose.scale.set(s, s * (0.94 + 0.158 * Math.sin(i * 2.433)), s)
      pose.position.set(x, y, z)
      pose.updateMatrix()
      patch.setMatrixAt(i, pose.matrix)
    })
    group.add(patch)
  }
  w.scene.add(group)
  w.after.push(() => focus(w, group))
}

// Keep the colour patches on distant ridges, but drop individual fronds,
// berries and branch tips once the whole clump occupies only a few pixels.
function skyline(type) {
  const f = new Forms()
  if (type === 0 || type === 1 || type === 5) {
    const tall = type === 5,
      tint = color(tall ? 0x365439 : type === 1 ? 0x80643c : 0x607235)
    rings(
      f,
      5,
      6,
      (j, a) => {
        const width = (tall ? [0.33, 0.42, 0.37, 0.241, 0.012] : [0.39, 0.62, 0.68, 0.51, 0.05])[j]
        return [
          width * Math.cos(a),
          j * (tall ? 0.362 : 0.237) + 0.069 * Math.cos(2 * a),
          width * Math.sin(a),
        ]
      },
      (_, y) => tint.clone().multiplyScalar(0.57 + 0.59 * y)
    )
  } else {
    const tint = color([0, 0, 0x728831, 0xbf963e, 0x7e82ac, 0, 0x5b3825][type])
    const blades = new Leaves()
    for (let j = 0; j < 6; j++)
      blades.leaf(
        0,
        -0.07,
        0,
        j * 2.4,
        type === 2 ? 0.78 : 0.354,
        type === 6 ? 0.041 : 0.131,
        0.64 + (j % 3) * 0.17,
        tint,
        0.131
      )
    blades.mesh(f)
  }
  return f.mesh().geometry
}

function focus(w, near) {
  const far = new T.Group(),
    batches = []
  far.name = 'Дальние склоны'
  for (const patch of near.children) {
    const distant = new T.InstancedMesh(skyline(patch.userData.species), w.hillPaint, patch.count)
    distant.name = patch.name
    distant.count = 0
    for (const mesh of [patch, distant]) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
    }
    far.add(distant)
    batches.push([patch.instanceMatrix.array.slice(), patch, distant])
  }
  w.scene.add(far)
  const previous = new T.Vector3(Infinity, 0, 0)
  const detail = w.detailAt
  w.detailAt = (eye, t) => {
    detail?.(eye, t)
    if (previous.distanceToSquared(eye) < 1.69) return
    previous.copy(eye)
    for (const [all, patch, distant] of batches) {
      patch.count = distant.count = 0
      for (let i = 0; i < all.length; i += 16) {
        const d2 = (all[i + 12] - eye.x) ** 2 + (all[i + 13] - eye.y) ** 2 + (all[i + 14] - eye.z) ** 2
        const target = d2 < (21 + 16 * all[i + 5]) ** 2 ? patch : distant
        const offset = 16 * target.count++
        for (let j = 0; j < 16; j++) target.instanceMatrix.array[offset + j] = all[i + j]
      }
      patch.instanceMatrix.needsUpdate = distant.instanceMatrix.needsUpdate = true
    }
  }
}
