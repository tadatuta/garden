import { Group, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { terrainY } from '../grove.js'
import { height } from '../map.js'
import { placeParts } from '../sculpt.js'

// The crowd hides the lower half of both beasts. Set them on the
// timberwork behind the players so they can still be seen from the bank.
export function trestle(w, table) {
  const root = new Group()
  root.name = 'Над левым краем стола'
  root.position.set(-5.811, 2.17, -1.755)
  table.add(root)
  root.updateWorldMatrix(true, false)
  const m = new Model(w, 1407, 810, 'Козлы за игроками')
  const brown = color(0x744226)
  function plank(at, size, rotation = [0, 0, 0], grain = 0) {
    const first = m.shapes.length
    const g = mergeVertices(new RoundedBoxGeometry(...size, w.cpu ? 2 : 4, 0.009))
    m.ink(g, (x, y, z) => {
      const v = grain === 0 ? x : grain === 1 ? y : z
      const u = grain === 0 ? z - 0.8 * y : x - 0.53 * z
      const seam = 143 * u + 4.2 * fb(4 * v, u * 8)
      const rubbed = Math.abs(y) / (size[1] * 0.5)
      return brown
        .clone()
        .multiplyScalar(0.57 + 0.16 * Math.sin(seam) + 0.44 * fb(4 * v, 53 * u) + 0.22 * rubbed)
    })
    placeParts(m, first, at, rotation)
  }
  const foot = (x, z) => {
    const p = root.localToWorld(new Vector3(x, 0, z))
    return (w.ground ? terrainY(w.ground, p.x, p.z) : height(p.x, p.z)) - p.y
  }
  for (let i = -1; i <= 1; i++) {
    const z = 0.351 * i
    plank([-0.32, -0.068, z], [2.212, 0.136, 0.349])
    for (const x of [-1.319, 0.681]) {
      m.oval([x, 0, z], [0.016, 0.0008, 0.016], 0x37291c, [0, 0, 0], 12)
      m.oval([x, 0.0005, z], [0.012, 0.00063, 0.011], 0xa07442, [0, 0, 0], 12)
    }
  }
  for (const x of [-1.131, 0.51]) {
    plank([x, -0.214, 0], [0.178, 0.156, 1.12], [0, 0, 0], 2)
    for (const d of [-1, 1]) {
      const z = d * 0.481
      const drop = -foot(x, z) + 0.037 - 0.24
      plank(
        [x, -0.24 - drop * 0.5, z - d * 0.116],
        [0.132, Math.hypot(drop, 0.232), 0.128],
        [Math.atan2(-d * 0.232, drop), 0, 0],
        1
      )
      const post = new Vector3(x, -0.637, z - d * 0.162)
      m.rod([x - 0.094, post.y, post.z], [x + 0.094, post.y, post.z], 0.021, 0.021, 0x241910, 12)
      for (const side of [-1, 1])
        m.oval([x + side * 0.093, post.y, post.z], [0.006, 0.024, 0.024], 0x99652d, [0, 0, 0], 14)
      for (let k = 0; k < 5; k++) {
        const line = Array.from({ length: 6 }, (_, j) => {
          const t = j / 5
          return [
            x + 0.024 * (k - 2) + 0.004 * Math.sin(4 * t + k),
            -0.33 - t * (drop - 0.21),
            d * (0.3135 + (0.232 * (0.09 + t * (drop - 0.21))) / drop),
          ]
        })
        m.curl(line, [0.0001, 0.0015, 0.001, 0.0001], k % 2 ? 0x8d5126 : 0x372417, 9, 4)
      }
    }
    plank([x, -0.637, 0], [0.137, 0.118, 0.704], [0, 0, 0], 2)
    plank([x, -1.806, 0], [0.107, 0.131, 0.922], [0, 0, 0], 2)
  }
  plank([-0.31, -0.624, 0], [1.96, 0.127, 0.111])
  for (const d of [-1, 1]) {
    plank([-0.31 + 0.524 * d, -1.213, 0], [0.094, 1.331, 0.087], [0, 0, -0.444 * d], 1)
    const x = -0.31 + 0.82 * d
    for (const z of [-0.207, 0.207])
      m.oval([x, -0.686, z], [0.022, 0.007, 0.021], 0x332419, [0, 0, 0], 12)
  }
  // Only heads and shoulders show above the crowd in the painting.
  // Continue the trestle down to the broken edge of the table.
  for (const [x, y, z, width, depth, count] of [
    [-2.601, -0.525, 1.115, 1.124, 1.036, 4],
    [-2.804, -0.256, -0.057, 0.956, 1.216, 4],
    [-1.879, -0.26, -0.057, 0.884, 1.216, 4],
    [1.29, -0.372, -0.057, 0.962, 1.216, 4],
    [-1.461, -0.73, 1.12, 1.108, 1.018, 4],
    [-1.991, -1.306, 2.27, 0.963, 1.214, 4],
    [-1.64, -2.07, 3.731, 1.064, 1.692, 5],
    [0.165, -0.48, 1.085, 2.13, 1.018, 4],
    [0.338, -0.89, 2.208, 1.34, 1.046, 4],
    [-0.925, -1.51, 2.208, 1.155, 1.046, 4],
    [-0.391, -1.97, 3.421, 1.42, 1.068, 4],
    [0.05, -2.263, 4.516, 1.132, 1.048, 4],
  ]) {
    const spacing = depth / count
    for (let j = 0; j < count; j++) {
      const along = z + (j - (count - 1) / 2) * spacing
      plank([x, y - 0.061, along], [width, 0.122, spacing - 0.002])
      for (const d of [-1, 1])
        m.oval([x + d * (width / 2 - 0.164), y, along], [0.013, 0.001, 0.013], 0x412920)
    }
    for (const d of [-1, 1]) {
      const end = x + d * (width / 2 - 0.164)
      if (y < -2.2) {
        const drop = y - foot(end, z) + 0.03
        plank([end, y - drop / 2 - 0.043, z], [0.145, drop - 0.086, depth - 0.07], [0, 0, 0], 2)
        const p = root.localToWorld(new Vector3(end, 0, z))
        w.block(p.x, p.z, 0.608)
        continue
      }
      plank([end, y - 0.188, z], [0.143, 0.135, depth - 0.038], [0, 0, 0], 2)
      for (const side of [-1, 1]) {
        const along = z + side * (depth * 0.5 - 0.136)
        // The longest deck extends past the central collision discs at both ends.
        if (Math.abs(along - z) > 0.51) {
          const leg = root.localToWorld(new Vector3(end, 0, along))
          w.block(leg.x, leg.z, 0.267)
        }
        const drop = y - 0.247 - foot(end, along) + 0.027
        plank([end, y - 0.247 - drop * 0.5, along], [0.114, drop, 0.138], [0, 0, 0], 1)
        m.oval([end, y - 0.382, along + side * 0.068], [0.021, 0.021, 0.006], 0x4e3721)
      }
      const p = root.localToWorld(new Vector3(end, 0, z))
      w.block(p.x, p.z, 0.605)
    }
    if (y > -1.7) plank([x, y - 0.497, z - 0.29], [width - 0.19, 0.098, 0.075])
    const p = root.localToWorld(new Vector3(x, 0, z))
    w.block(p.x, p.z, 0.61)
  }
  mount(m, root, [0, 0, 0])
  for (const x of [-1.107, -0.31, 0.485]) {
    const p = root.localToWorld(new Vector3(x, 0, 0))
    w.block(p.x, p.z, 0.727)
  }
  return root
}
