import { BufferAttribute, Quaternion, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind } from '../rig.js'
import { rings } from '../sculpt.js'

function coif(m, slot) {
  // The two temple rolls turn in opposite directions. A fine strand
  // of flax catches the light on each turn of the wider auburn lock.
  for (const d of [-1, 1]) {
    for (const j of [-1, 0, 1]) {
      const path = Array.from({ length: 59 }, (_, i) => {
        const t = i / 58
        const a = -0.23 + d * (2.06 + d * 0.23) * t
        const turn = TAU * (3.4 * t + j / 3)
        const arc = 0.91 + 0.54 * t + 0.069 * Math.sin(turn) + 0.084 * Math.sin(5 * t)
        const lift = 0.044 + 0.056 * Math.cos(turn) - 0.115 * (2 * t - 1) ** 6
        return [
          (0.754 + lift) * Math.sin(arc) * Math.sin(a),
          0.14 + (0.962 + lift) * Math.cos(arc),
          (0.859 + lift) * Math.sin(arc) * Math.cos(a) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.016, 0.056, 0.061, 0.052, 0.007],
        [0x774326, 0xd49b52, 0x965729][j + 1],
        75,
        7
      )
      bind(lock, slot, 2)
    }
  }

  // A pleated silk cup rests around the parting. The herb's stalks
  // disappear into the narrow neck below the first row of florets.
  const profile = [
    [0, 0.76],
    [0.51, 0.777],
    [0.667, 0.876],
    [0.617, 0.993],
    [0.474, 1.084],
    [0.474, 1.172],
    [0.693, 1.299],
    [0, 1.32],
  ]
  const deep = color(0x183334),
    jade = color(0x609d8d)
  rings(
    m,
    profile.length,
    72,
    (j, t) => {
      const [r, y] = profile[j]
      const fold = r * (1 + 0.029 * Math.cos(18 * t))
      return [fold * Math.sin(t), y, 1.09 * fold * Math.cos(t) - 0.057]
    },
    (x, y, z, i) =>
      deep.clone().lerp(jade, 0.43 + 0.3 * Math.cos((i * Math.PI) / 2) + 0.12 * Math.cos(y * 34))
  )
  for (const y of [1.086, 1.164])
    m.ring([0, y, -0.057], 0.496, 0.026, 0xdeac54, undefined, 48).scale(1, 1, 1.065)
  const scallop = Array.from({ length: 121 }, (_, i) => {
    const a = (TAU * i) / 120
    const loop = Math.cos(12 * a)
    const r = 0.658 + 0.019 * loop
    return [r * Math.sin(a), 0.865 - 0.057 * loop, 1.09 * r * Math.cos(a) - 0.057]
  })
  m.curl(scallop, [0.015, 0.017, 0.015], 0xd8ac5b, 132, 5)
  for (let i = 0; i < 120; i += 10) m.oval(scallop[i], [0.034, 0.046, 0.034], 0xffeccc, [], 8)
}

function snowball(m) {
  // Each flower opens out of the greenish heart of the umbel. The
  // five lobes curl back at their tips and fold into a darker throat.
  const centre = new Vector3(0, 2.344, -0.057)
  const shadow = color(0x83875b),
    light = color(0xfffae8)
  m.oval(
    centre.toArray(),
    [1.33, 1.151, 1.33],
    (x, y, z) =>
      shadow.clone().lerp(light, 0.49 + 0.21 * (y - centre.y) + 0.094 * Math.sin(x * 43 + z * 27)),
    [],
    32
  )
  const profile = [
    // radius, lift, amount of white
    [0, -0.105, 0.19],
    [0.164, 0.028, 0.38],
    [0.298, 0.095, 0.79],
    [0.319, 0.121, 0.99],
    [0.209, 0.137, 0.94],
    [0.069, 0.086, 0.73],
    [0, 0.071, 0.42],
  ]
  const n = m.world.cpu ? 15 : 25
  const count = 81
  for (let k = 0; k < count; k++) {
    const y = 1 - (1.91 * (k + 0.5)) / count
    const r = Math.sqrt(1 - y * y)
    const a = k * Math.PI * (3 - Math.sqrt(5))
    const normal = new Vector3(r * Math.sin(a), y, r * Math.cos(a))
    const east = new Vector3(Math.cos(a), 0, -Math.sin(a))
    const north = east.clone().cross(normal)
    const base = normal
      .clone()
      .multiply(new Vector3(1.33, 1.151, 1.33))
      .add(centre)
    const size = 1 + 0.104 * Math.cos(12.1 * k)
    const white = light.clone().multiplyScalar(0.953 + 0.117 * y + 0.068 * Math.sin(a * 5))
    const point = new Vector3()
    rings(
      m,
      profile.length,
      n,
      (j, t) => {
        const [width, h] = profile[j]
        const notch = (0.5 - 0.5 * Math.cos(5 * t)) ** 2
        const s = width * size * (1 - 0.49 * notch)
        return point
          .copy(base)
          .addScaledVector(normal, h * size + width * (0.131 * Math.sin(3 * t + a) - 0.23 * notch))
          .addScaledVector(east, s * Math.sin(t + a))
          .addScaledVector(north, s * Math.cos(t + a))
          .toArray()
      },
      (x, y, z, i) => shadow.clone().lerp(white, profile[Math.floor(i / n)][2])
    )
    const pollen = point.copy(base).addScaledVector(normal, 0.101 * size)
    const seed = m.oval(pollen.toArray(), [0.047, 0.047, 0.047], k % 3 ? 0xffdf88 : 0xffedb2, [], 7)
    m.luminous(seed)
  }
}

function reply(a) {
  const { mount } = a
  const direction = a.body.arms.map(({ wrist, elbow }) =>
    new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  )
  const aim = new Vector3(),
    offset = new Vector3(),
    turn = new Quaternion()
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const gait = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = Math.sin(gait + 0.61 * d) * (mount.gaitWeight ?? 1)
    // Listen first, then lift the far wrist beside the shoulder and
    // mark each breath of the reply. The near hand stays by the mane.
    const lift = d > 0 ? 0.34 * glance + 0.84 * braced + 0.14 * lip : 0
    aim.set(0.063 * d + 0.12 * lift, -0.2 + 1.18 * lift + 0.062 * step, 1 - 0.66 * lift).normalize()
    turn.setFromUnitVectors(direction[d < 0 ? 0 : 1], aim)
    offset.fromArray(wrist).applyQuaternion(turn)
    aim.set(
      d * (0.277 + 0.011 * step + 0.092 * lift),
      0.343 + 0.019 * step + 0.241 * lift + 0.031 * braced,
      0.381 - 0.021 * braced - 0.058 * lift
    )
    target.makeRotationFromQuaternion(turn).setPosition(aim.sub(offset))
  }
}

export function blossom(w, a) {
  const { b } = a
  a.o.name = 'Всадница с белым соцветием'
  a.o.rotation.x = 0.036
  // Long straight bridge, a narrow forehead over broad cheeks and
  // one higher corner of the mouth. Echo the coif in the gold-edged sash.
  b[27].elements.splice(0, 8, 0.52, -0.09, 0.16, 0.37, -0.38, 0.62, 0.28, -0.32)
  b[27].elements.splice(8, 4, ...color(0x356d61).toArray(), 3)
  b[30].fromArray([
    -0.37, 0.38, 0.89, 0.19, -0.32, 0.89, -0.39, 0.68, -0.26, -0.51, -0.43, -0.63, -0.51, 0.72, -0.22,
    0.66,
  ])
  b[31].elements.splice(0, 7, -0.38, 0.19, -0.58, 0.27, 0.29, -0.46, 0.72)
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.93],
    voice: 'laugh',
    rate: 0.92,
    look: 0.93,
    pitch: 0.52,
    brace: 0.64,
    clutch: 0.42,
    breath: 4.29,
  }
  reply(a)
  const m = new Model(w, a.u, a.v, 'Белые цветы на шёлковой шапочке')
  const { slot } = a.body.face
  coif(m, slot)
  snowball(m)
  assign(m, 0, slot)
  for (const g of m.shapes) {
    if (g.hasAttribute('art')) continue
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const crown = m.mesh(w.flesh)
  crown.geometry.applyMatrix4(b[28])
  crown.name = m.name
  crown.onBeforeRender = a.o.onBeforeRender
  a.o.add(crown)
}
