import { PlaneGeometry, BufferGeometry, Float32BufferAttribute, MathUtils } from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { Leaves, terrainY } from '../grove.js'
import { sceneRandom } from '../identity.js'
import { rustle, brushTime } from './thicket.js'
import { pulse } from '../rig.js'
import { X, Z } from '../map.js'

const { smoothstep, lerp } = MathUtils

// Atlas 370–421, 774–805. The dark cut at the left is higher than
// the little arch. The face recedes behind the grazing rabbit on the right.
export function burrow(w) {
  const x = X(386),
    z = Z(799)
  const y = terrainY(w.ground, x, z)
  const f = new Forms()
  const root = (u, v) => terrainY(w.ground, x + u, z + v) - y
  const vertices = [],
    indices = [],
    dyes = []
  const columns = w.cpu ? 64 : 112
  const span = 15
  for (let j = 0; j <= columns; j++) {
    // Keep several columns on the spring of the arch even on a phone.
    const t = (4 * j) / columns - 1.5
    const u = t * (0.52 + 0.43 * Math.abs(t))
    const hollow = Math.exp(-(((u + 0.67) / 0.25) ** 2))
    const face =
      0.27 -
      1.04 * smoothstep(u, 0.18, 0.89) -
      0.52 * (1 - smoothstep(u, -1.15, -0.33)) -
      0.24 * hollow +
      0.06 * Math.sin(4 * u)
    const toe = root(u, face)
    const side = smoothstep(u, -1.64, -0.63) * (1 - smoothstep(u, 2.37, 3.8))
    const ridge =
      side * (1.68 + 0.037 * Math.cos(4.8 * u) + 0.023 * Math.sin(11 * u) + 0.021 * fb(13 * u, 0)) - 0.43
    const arch = Math.sqrt(Math.max(0, 1 - ((u + 0.06) / 0.321) ** 2))
    const lip = toe - 0.107 + 0.492 * arch
    const shade = clamp(0.59 + 0.18 * fb(u * 5, 0) + 0.09 * Math.cos(u * 47) - 0.75 * hollow)
    const soil = color(0x4a321c).lerp(color(0xb37d39), shade)
    const turf = color(0x454414).lerp(color(0x938832), 0.56 + 0.24 * Math.cos(5 * u))
    const row = (height, depth, dye, k = 1) => {
      const id = vertices.length / 3
      vertices.push(u, height, face - depth)
      dyes.push(dye.r * k, dye.g * k, dye.b * k)
      if (j && id % span) indices.push(id - span - 1, id - 1, id, id - span - 1, id, id - span)
    }
    // Return the vault into a blind passage. The far wall and both
    // springings disappear through the walking mesh below the threshold.
    row(root(u, face - 0.94) - 0.23, 0.94, color(0x100e09))
    row(lip - 0.09, 0.82, color(0x110f0b))
    row(lip + 0.02, 0.48, color(0x17130c))
    row(lip, 0.12, soil, 0.15)
    row(lip, 0, soil, 0.35)
    row(lerp(lip, ridge, 0.17), -0.025, soil, 0.71)
    row(lerp(lip, ridge, 0.49), 0.02 + 0.17 * hollow, soil, 0.89)
    row(lerp(lip, ridge, 0.74), 0.06, soil, 1.04)
    row(ridge - 0.185, 0.01, soil, 0.77)
    row(ridge - 0.12, -0.09, turf, 0.62)
    row(ridge - 0.057, -0.135, turf, 0.95)
    row(ridge, 0, turf, 1.12)
    row(ridge + 0.01, 0.51, turf)
    row(ridge * 0.69, 1.11, turf, 0.79)
    row(root(u, face - 1.88) - 0.25, 1.88, turf, 0.73)
  }
  const bank = new BufferGeometry()
  bank.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  bank.setIndex(indices)
  bank.computeVertexNormals()
  f.ink(bank, (_, y, z, i) => color(0).fromArray(dyes, i * 3))
  const r = sceneRandom('creation/sod', w.cpu)
  // The floor follows the walkable triangles. Bury the outer edge of
  // the apron and take the ochre through to black inside the tunnel.
  const apron = new PlaneGeometry(1.44, 1.78, 24, 30).rotateX(-Math.PI / 2).translate(-0.18, 0, 0.08)
  const p = apron.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getZ(i)
    const distance = Math.hypot((u + 0.18) / 0.72, (v - 0.08) / 0.89)
    const h = 0.036 - 0.123 * smoothstep(distance, 0.58, 1) + 0.021 * fb(9 * u, v * 8)
    p.setY(i, root(u, v) + h)
  }
  apron.computeVertexNormals()
  f.ink(apron, (u, h, v) =>
    color(0x100d09).lerp(color(0x896332), smoothstep(v, 0.14, 0.78) * (0.68 + 0.22 * fb(15 * u, 9 * v)))
  )
  const blades = new Leaves()
  const edge = (i, row) => vertices.slice((span * i + row) * 3, (span * i + row) * 3 + 3)
  for (let j = 1; j < columns; j++) {
    const [u, h, v] = edge(j, 11)
    if (h < 0.34) continue
    for (let l = 0; l < 5; l++) {
      blades.leaf(
        u,
        h - 0.024,
        v,
        r(0, 3.14),
        r(0.07, 0.18),
        0.016,
        r(-0.09, 0.15),
        color(l % 2 ? 0x827832 : 0x58551c),
        0.057,
        0.012
      )
    }
    if (j % 3 === 0) {
      f.curl(
        [edge(j, 9), [u + 0.012, h - 0.22, v - 0.004], [u - 0.04, h - r(0.25, 0.38), v + 0.02]],
        [0.012, 0.006, 0.001],
        0x594023,
        9,
        5
      )
    }
  }
  blades.mesh(f)
  const bankMesh = f.mesh(w.paint)
  bankMesh.name = 'Нора под дёрном'
  bankMesh.position.set(x, y, z)
  w.scene.add(bankMesh)
  for (const [u, v, radius] of [
    [-0.69, -0.48, 0.62],
    [0, -0.39, 0.67],
    [0.52, -1.03, 0.61],
    [1.43, -1.42, 0.79],
    [2.43, -1.4, 0.78],
    [3.11, -1.38, 0.48],
  ])
    w.block?.(x + u, z + v, radius)
  const shoots = []
  for (const [i, offset] of [0.61, 0.36, 0.85, 1.26, 1.76, 2.21, 2.67].entries()) {
    let j = 0
    while (edge(j, 11)[0] < offset) j++
    const [u, h, v] = edge(j, 11)
    const bush = shrub(w, i)
    bush.position.set(u, h - 0.101, v - 0.27)
    bankMesh.add(bush)
    shoots.push(bush)
  }
  gust(w, shoots)
}

// The uppermost shoots in the plate are fine pale hooks carrying little
// paired leaves. Give each stem its own plane, with the broadest sprays below.
function shrub(w, index) {
  const r = sceneRandom('creation/thicket/' + index, w.cpu)
  const f = new Forms(),
    leaves = new Leaves()
  const count = w.cpu ? 8 : 13
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + index * 1.7
    const reach = r(0.3, 0.85),
      rise = (i === 0 ? 1.48 : r(0.46, 0.95)) * (index === 1 ? 0.67 : 1)
    const twig = (t) => {
      const d = reach * (t ** 1.32 + 0.24 * Math.sin(t * 4.65))
      return [d * Math.cos(a), rise * (t + 0.16 * Math.sin(t * 2.69) - 0.45 * t ** 7), d * Math.sin(a)]
    }
    const pale = i % 5 === 0
    f.curl(
      [0, 0.26, 0.56, 0.74, 0.87, 1].map(twig),
      [0.021, 0.014, 0.009, 0.007, 0.005, 0.002],
      pale ? 0xb19b42 : 0x4a4219,
      18,
      6
    )
    for (let j = 0; j < 12; j++) {
      const t = 0.21 + 0.065 * j
      const origin = twig(t)
      const tint = color(0x30310d).lerp(color(pale ? 0xd1bd58 : 0x969029), t * r(0.25, 1))
      for (const d of [-1, 1]) {
        const l = r(0.12, 0.164) * (1.52 - t)
        leaves.leaf(...origin, a + d * r(0.52, 1.57), l, l * 0.32, r(-0.02, 0.098), tint, l * 0.24, 0.011)
      }
    }
  }
  leaves.mesh(f)
  const o = f.mesh(w.paint)
  o.name = 'Ветви над норой'
  return o
}

// Carry the two accents of the brush recording across the crown.
// Move the emitter with the first spray and keep every pivot rooted.
function gust(w, shoots) {
  shoots[0].userData.foley = rustle
  w.animate.push((t) => {
    const sample = brushTime(t)
    for (let i = 0; i < shoots.length; i++) {
      const s = sample - i * 0.052
      const bend = pulse(s, 0.02, 0.44, 0.48, 0.95) + 0.69 * pulse(s, 0.86, 1.13, 1.18, 1.62)
      const returnBend = pulse(s, 0.56, 0.87, 0.92, 1.28) + 0.47 * pulse(s, 1.28, 1.6, 1.63, 2.08)
      shoots[i].rotation.z = 0.14 * bend - 0.043 * returnBend
      shoots[i].rotation.x = 0.035 * bend * Math.sin(s * 7 + i)
    }
  })
}
