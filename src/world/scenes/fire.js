import { distantFord } from '../distantFord.js'
import { PlaneGeometry } from 'three'
import { Model } from '../art.js'
import { color, clamp } from '../../paint.js'

// In the middle of the water a figure stands in a tall slit of light.
// The four pale diagonals behind the hut suggest the sails of a post mill.
export default function (w) {
  const u = 1591,
    v = 216
  const m = new Model(w, u, v, 'Мельница над чёрной водой')
  const iron = 0x1b1918,
    edge = 0x78442b
  const tar = (x, y, z) =>
    color(0x16191a).lerp(color(0x75402b), clamp(0.11 * y - 0.17 * z + 0.08 * Math.sin(8 * x)))
  m.box([0, 0.63, 0], [0.39, 2.39, 0.39], tar)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      m.rod([s * 1.17, -0.53, t * 0.72], [0, 1.36, 0], 0.17, 0.115, tar, 4)
      m.box([s * 0.98, 0.01, t * 0.6], [0.35, 1.17, 0.34], tar)
      m.box([s * 0.98, 0.45, t * 0.6], [0.37, 0.09, 0.36], iron)
    }
    m.box([0, 1.38, s * 0.66], [2.29, 0.22, 0.21], tar)
    m.box([s * 1.04, 2.84, 0], [0.13, 2.55, 1.74], tar)
    for (let j = 0; j < 11; j++) {
      const y = 1.68 + j * 0.231
      m.box([s * 1.115, y, 0], [0.06, 0.244, 1.81], tar, [0, 0, 0.11 * s])
      const x = s === 1 ? 0.58 : -0.82
      const g = m.box([x, y, 0.894], [s === 1 ? 1.05 : 0.58, 0.24, 0.091], tar, [-0.132, 0, 0])
      m.wash(g, [s === 1 ? 1589 : 1580, 205 - j * 0.91, 3, 0.92], 0.43)
    }
    m.box([s * 0.59, 4.57, 0], [1.63, 0.17, 2.04], tar, [0, 0, -s * 0.72])
    m.box([s * 1.14, 4.02, 0], [0.11, 0.1, 2.03], edge)
  }
  m.box([0, 1.51, 0], [2.31, 0.14, 2.01], tar)
  m.box([0, 2.84, -0.86], [2.16, 2.55, 0.14], tar)
  const gable = m.box([0, 4.04, 0], [1.49, 1.49, 1.78], tar, [0, 0, Math.PI / 4])
  const roof = gable.attributes.position
  for (let j = 0; j < roof.count; j++) roof.setY(j, Math.max(4.04, roof.getY(j)))
  gable.computeVertexNormals()
  m.box([-0.24, 3.83, 0.89], [0.67, 0.6, 0.08], tar)
  for (const s of [-1, 1]) {
    m.box([-0.24 + s * 0.306, 2.58, 0.87], [0.074, 1.99, 0.23], edge)
  }
  m.luminous(
    m.box([-0.24, 2.6, 0.49], [1.28, 2.43, 0.05], (x, y) =>
      color(0xffedab).lerp(color(0xb87132), clamp(0.24 * (y - 1.5) + 0.39 * Math.abs(x + 0.24)))
    )
  )
  // Tile 62 shows a dark figure against the slit, with the head slightly off centre.
  const cloakX = -0.24,
    cloakY = 1.58,
    cloakZ = 0.79
  const drape = (angle, h) => 0.67 * Math.cos(3 * angle + 1.2 * h) + 0.33 * Math.sin(5 * angle - 2 * h)
  const soot = color(0x131516),
    firelight = color(0x694026)
  const hem = (x, y, z) => {
    const h = (y - cloakY) / 0.52
    const fold = drape(Math.atan2(x - cloakX, cloakZ - z), h)
    const bounce = clamp((cloakZ - z) * 5.1) * (0.44 + 0.25 * fold)
    return soot.clone().lerp(firelight, bounce)
  }
  const profile = [
    [0, 0],
    [0.139, 0],
    [0.1, 0.29],
    [0.124, 0.42],
    [0.073, 0.5],
    [0, 0.52],
  ]
  const cloak = m.lathe([cloakX, cloakY, cloakZ], profile, hem, 12)
  const cloth = cloak.attributes.position
  for (let j = 0; j < cloth.count; j++) {
    const x = cloth.getX(j) - cloakX,
      z = cloth.getZ(j) - cloakZ,
      h = (cloth.getY(j) - cloakY) / 0.52
    const rise = clamp(h * 5)
    const fold = drape(Math.atan2(x, -z), h) * (0.13 - 0.08 * h) * rise
    cloth.setX(j, cloakX + x * (1 + fold) - 0.025 * h * h)
    cloth.setZ(j, cloakZ + z * (1 - 0.19 * rise + fold) + 0.015 * Math.sin(Math.PI * h))
  }
  cloak.computeVertexNormals()
  // Join the normals at the duplicated longitude on the front of the cloak.
  const normals = cloak.attributes.normal
  const lastRow = normals.count - profile.length
  for (let j = 0; j < profile.length; j++) {
    const opposite = lastRow + j
    const x = normals.getX(j) + normals.getX(opposite),
      y = normals.getY(j) + normals.getY(opposite),
      z = normals.getZ(j) + normals.getZ(opposite)
    const length = Math.hypot(x, y, z) || 1
    normals.setXYZ(j, x / length, y / length, z / length)
    normals.setXYZ(opposite, x / length, y / length, z / length)
  }
  m.oval([cloakX - 0.025, 2.135, cloakZ], [0.076, 0.108, 0.086], hem, [0.09, 0, 0.14])
  m.rod([0, 3.4, -0.87], [0, 3.4, -1.6], 0.17, 0.14, iron)
  const house = m.place(1, 0, 0, 0)
  house.userData.foley = { profile: ['creak', 8.1, 0.18, 21, 0.72, 'chain'], point: [0, 3.4, -1.18] }

  const r = new Model(w, u, v, 'Опалённые крылья мельницы')
  r.rod([0, 0, -0.19], [0, 0, 0.21], 0.24, 0.24, tar, 8)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const root = r.shapes.length
    r.rod([0, 0, 0], [3.16, 0, 0], 0.103, 0.038, tar, 6)
    r.rod([0.89, -0.48, -0.11], [3.08, -0.46, 0.1], 0.03, 0.019, edge, 5)
    for (let j = 0; j < 10; j++) {
      const x = 0.89 + 0.243 * j
      r.rod([x, 0.08, 0], [x, -0.51, (j - 4.5) * 0.024], 0.025, 0.019, tar, 5)
    }
    const sail = new PlaneGeometry(1, 1, 24, 5)
    const p = sail.attributes.position
    for (let j = 0; j < p.count; j++) {
      const f = p.getX(j) + 0.5,
        g = 0.5 - p.getY(j)
      const singe = i === 2 ? 0.23 * Math.max(0, Math.sin(17 * f)) ** 4 : 0
      p.setXYZ(
        j,
        0.89 + f * (i === 1 ? 1.46 : 2.19),
        -(0.48 - singe) * g,
        g * (0.21 * f - 0.11) + 0.088 * Math.sin(Math.PI * g) * Math.sin(Math.PI * f)
      )
    }
    sail.computeVertexNormals()
    r.ink(sail, (x, y) => color(0xf2cd7e).lerp(color(0x472c21), clamp(0.33 * (x - 0.89) - 0.34 * y)))
    for (let j = root; j < r.shapes.length; j++) r.shapes[j].rotateZ(a)
  }
  const sails = r.place(1, 0, 0, 3.4)
  sails.position.z -= 1.39
  w.animate.push((t) => {
    sails.rotation.z = Math.PI / 4 - 0.254 * t + 0.14 * Math.sin(0.93 * t) + 0.027 * Math.sin(2.12 * t)
  })
  distantFord(w)
}
