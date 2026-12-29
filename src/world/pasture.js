import * as T from 'three'
import { radial } from '../forms.js'
import { X, Z, height } from './map.js'
import { ivory, brown } from './art.js'
import { terrainY } from './grove.js'

// The positions are needed before the animals are built, when the groves
// are planted. Keep the same source for placement and clearances.
export const herd = [
  [81, 382, 0.89, 2.6, 'unicorn', ivory],
  [101, 385, 0.83, 2.89, 'horse', 0xaa8752],
  [54, 362, 0.81, 2.27, 'stag', 0x644727],
  [104, 415, 0.84, -0.11, 'stag', 0x9d784a],
  [274, 373, 0.79, -2.7, 'dog', 0xa7783c],
  [392, 278, 1.02, 2.95, 'boar', 0x393835],
  [318, 246, 0.66, 2.8, 'stag', brown],
  [339, 263, 0.77, -0.53, 'cat', 0x362c1b],
  [78, 345, 0.6, 0.3, 'dog', 0x62563c],
  [59, 865, 0.83, 2.91, 'cat', 0x9c672e],
  [178, 935, 1.19, 2.52, 'dog', 0x443e36],
  [382, 550, 0.51, 0.19, 'boar', ivory],
]

// Five much smaller silhouettes below the sow, each with room to turn.
export const litterSites = [
  [379, 299, 0.96, 2.94],
  [394, 300, 0.94, 2.97],
  [397, 309, 0.9, 2.8],
  [424, 282, 0.82, 3.23],
  [412, 294, 0.87, 3.12],
]
export const ridgeSites = [
  [307, 253, 0.52, -2.94, 'stag', 0x75502b, 'Лань на ближнем склоне'],
  [339, 238, 0.49, -2.49, 'horse', 0x383831, 'Серая голова за рогами'],
  [390, 222, 0.52, 0.12, 'stag', 0x736f5d, 'Светлая лань у леса'],
  [42, 344, 0.52, 2.35, 'stag', 0x37281e, 'Тёмная спина в роще'],
  [65, 341, 0.46, 2.81, 'goat', 0x71472b, 'Короткие рога у леса'],
  [303, 275, 0.69, -2.61, 'cat', 0x8f6038, 'Хищник над добычей'],
  [295, 248, 0.45, 0.18, 'doe', 0x955d27, 'Светлое брюхо за гребнем'],
]
export function reachRadius(kind) {
  // Include the turn of the neck while grazing, antlers, horn and the
  // end of the moving tail. A short camera cylinder cannot cover these.
  if (kind === 'unicorn') return 3.34
  if (kind === 'stag' || kind === 'horse' || kind === 'lion' || kind === 'chimera') return 2.51
  if (kind === 'boar') return 1.89
  return 2.07
}
// The painted heads overlap. Unfold the white animal 77 cm toward the
// near bank, perpendicular to its spine. Keep the atlas identity for cues.
export function bankPosition(u, v) {
  return u === 81 && v === 382 ? [76, 387.5] : [u, v]
}
function clearings() {
  const areas = [...herd, ...ridgeSites].map(([u, v, s, , kind]) => {
    const [a, b] = bankPosition(u, v)
    return [X(a), Z(b), s * reachRadius(kind)]
  })
  for (const [u, v, s] of litterSites) areas.push([X(u), Z(v), s * 0.64])
  areas.push([X(148), Z(333), 5.38], [X(336), Z(404), 4.29], [X(332), Z(308), 2.16])
  return areas
}

// The outer course carries up to four abreast. Include the flanking
// chestnut and the end of the fish when reserving trees and undergrowth.
export const outerMargin = 3.06

export function courses(w) {
  return (w.courses ??= [0, 1].map((lane) => {
    const ellipse = []
    radial(44, (x, z) =>
      ellipse.push(new T.Vector3(X(913 + x * (226 + lane * 42)), 0, Z(450 + z * (66 + lane * 19))))
    )
    const curve = new T.CatmullRomCurve3(ellipse, true)
    const track = curve.getSpacedPoints(572)
    const length = curve.getLength()
    // Ease the two lines together past the shell bearers in the east
    // and the rock below the fountain in the north. Preserve the original
    // sample order and the timing of the portraits.
    const edge = X(913 + (226 + lane * 42))
    // Four abreast need another half metre at the two narrow points.
    // Only their line cuts inside. Keep the three bearers on the slope
    // where their arms and the common load have already been fitted.
    const broad = lane ? track.map((p) => p.clone()) : null
    function bend(path, east, north) {
      for (const p of path) {
        p.x -= east * Math.exp(-0.51 * (edge - p.x))
        if (p.z < Z(420)) {
          const dx = Math.abs(p.x - X(907))
          p.z += north * (1 - T.MathUtils.smoothstep(dx, 1.37, 7.24))
          // Pass the two groups of swimmers below the gilded ledge.
          // Bend both lanes together so the flanking horses keep their room.
          p.z += 0.98 * (1 - T.MathUtils.smoothstep(dx, 2.7, 10))
        }
        p.y = terrainY(w.ground, p.x, p.z)
      }
    }
    bend(track, lane ? 1.081 : 0.983, lane ? 0.424 : 1.01)
    if (broad) bend(broad, 1.473, 0.875)
    return { track, broad, length }
  }))
}

// Move the whole tree, including its roots and the visitor collider. Don't
// perturb the random sequence for subsequent sculptures. Reserve both
// tracks, including the outside of a turn and the spaces between samples.
export function plantSite(w, x, z, s, search = true) {
  const trees = (w.trees ??= [])
  const ground = (w.pastures ??= clearings())
  const r = 2.68 * s + 0.08
  const fits = (u, v) => {
    if (ground.some(([a, b, d]) => (a - u) ** 2 + (b - v) ** 2 < (d + r) ** 2)) return false
    if (Math.abs(u - X(913)) > 25 + r || Math.abs(v - Z(450)) > 14 + r) return true
    return courses(w).every(({ track, broad }, lane) =>
      [track, broad].every(
        (path) =>
          !path ||
          path.every((p) => (p.x - u) ** 2 + (p.z - v) ** 2 > ((lane ? outerMargin : 1.84) + r) ** 2)
      )
    )
  }
  const add = (x, z) => {
    trees.push({ x, z, r })
    return [x, z]
  }
  if (fits(x, z)) return add(x, z)
  if (!search) return
  for (let d = 0.36; d < 8; d += 0.36) {
    for (let j = 0; j < 24; j++) {
      const u = x + Math.sin(j * 2.399) * d,
        v = z - Math.cos(j * 2.399) * d
      if (
        !fits(u, v) ||
        height(u, v) < 0.23 ||
        trees.some((t) => (t.x - u) ** 2 + (t.z - v) ** 2 < (0.21 * (t.r + r)) ** 2)
      )
        continue
      return add(u, v)
    }
  }
}

// A spatial lookup keeps shrub placement independent of the number of
// riders. Each sample reserves half the interval to its neighbours too.
export function grazingGround(w) {
  const grid = new Map()
  const cell = (x, z) => Math.floor(x / 4) + 128 * Math.floor(z / 4)
  const reserve = (x, z, r) => {
    const key = cell(x, z)
    if (!grid.has(key)) grid.set(key, [])
    grid.get(key).push({ x, z, r })
  }
  for (const area of w.pastures ?? []) reserve(...area)
  for (const [lane, track] of (w.tracks ?? []).entries())
    for (const p of track) reserve(p.x, p.z, lane ? outerMargin : 1.84)
  for (const p of w.courses?.[1]?.broad ?? []) reserve(p.x, p.z, outerMargin)
  for (const a of w.cast ?? []) {
    if (!a.beast || a.pace || a.o.parent !== w.scene) continue
    const { x, z } = a.o.position
    const s = a.o.scale.y
    if (a.beast.feet) reserve(x, z, s * reachRadius(a.beast.kind))
    else if (a.beast.kind === 'bird') reserve(x, z, s * 1.61)
    else if (a.beast.kind === 'rabbit') reserve(x, z, s * 0.73)
  }
  for (const a of w.walkingCast ?? [])
    if (a.beast)
      for (const paths of Object.values(a.paths))
        for (const path of paths ?? [])
          for (const p of path.points) reserve(p.x, p.z, reachRadius(a.beast.kind) * a.o.scale.y + 0.07)
  return (x, z, r) => {
    const k = cell(x, z)
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++) {
        const group = grid.get(k + 128 * j + i)
        if (group?.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2)) return true
      }
    return false
  }
}
