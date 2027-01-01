import { articulate, wing } from './wings.js'
import { blink, drift, pulse } from '../rig.js'
import { plume } from './plumage.js'
import { Studio } from './studio.js'
import { focal } from './register.js'
import { clamp, TAU, randomSeed } from '../../paint.js'

function oval(s, x, y, d, rx, ry, rz, c, segments = 20, plumage = null) {
  const form = plumage ? (...args) => plume(s, plumage, ...args) : s.loft.bind(s)
  return form(
    'v',
    Array.from({ length: 15 }, (_, i) => {
      const a = (Math.PI * i) / 14,
        k = Math.max(0.004, Math.sin(a))
      return [y - ry * Math.cos(a), x - rx * k, x + rx * k, d, rz * k]
    }),
    c,
    segments
  )
}
export function owl(w) {
  const s = new Studio(w, 'Сова · золотистое оперение')
  const d = 5.02
  oval(s, 111, 1430, d, 145, 199, 142, (u, v) => [0x625021, clamp((229 - u) * 0.08)], 32, 'ruff')
  for (const side of [-1, 1]) {
    const start = s.shapes.length
    s.egg(111 + side * 119, 1432, d, 37, 136, 74, [0x67502c, 0.69], side * 0.075, 23)
    for (let j = 0; j < 8; j++) {
      const z = d + (j - 3.5) * 0.061
      const x = 111 + side * (129 + 21 * Math.sin(j * 0.449))
      s.hose(
        [
          [x - 12 * side, 1340, z],
          [x, 1413, z],
          [x - 13 * side, 1517, z + 0.02],
          [x - 36 * side, 1577 - j * 4, z + 0.066],
        ],
        [4, 17, 13, 1.8],
        [j % 2 ? 0x674832 : 0x836338, 0.56]
      )
    }
    wing(s, start, side, [111 + side * 101, 1336, d], 0.72, true)
  }
  const face = new Studio(w, 'Сова · лицевой диск')
  face.bill = [141, 1217, 4.67]
  const lids = []
  const skin = oval(
    face,
    119,
    1205,
    d,
    131,
    126,
    118,
    (u, v, z) => [0x4b3617, clamp(0.51 + (d - z) * 3.4)],
    36,
    'owl'
  )
  for (const [x, y, r] of [
    [99, 1203, 25],
    [186, 1205, 22],
  ]) {
    const z = skin(x, y)
    // A forward-looking owl has two facial discs. The rim and the eyelids
    // are anchored in these discs even when the eyes are seen in profile.
    face.egg(x, y, z + 0.067, r * 1.94, r * 2.12, 37, [0x775629, 0.76], 0, 24)
    face.egg(x, y, z + 0.019, r * 1.38, r * 1.34, 19, [0x372613, 0.69], 0, 23)
    const tuft = randomSeed(x * 41)
    for (let i = 0; i < 41; i++) {
      const a = ((i + tuft(-0.29, 0.29)) * TAU) / 41
      const radiate = (t, bend, off) => {
        const u = x + Math.cos(a + bend) * t * r,
          v = y + Math.sin(a + bend) * t * r * 1.11
        return [u, v, Math.min(skin(u, v), z + off)]
      }
      const end = radiate(tuft(1.69, 2.12), 0.075, 0.083)
      if ((end[0] < 139 && x > 160) || (end[0] > 145 && x < 130)) continue
      face.hose(
        [radiate(1.04, 0, -0.012), radiate(1.34, 0.019, -0.016), radiate(1.61, 0.047, 0.012), end],
        [1.05, 2.36, 2.26, 0.29],
        [i % 3 ? 0xc59759 : 0x674821, 0.61],
        4
      )
    }
    face.egg(x, y, z - 0.013, r + 3, r + 2, 10, [0xa69864, 0.44], 0, 24)
    face.egg(x, y, z - 0.025, r, r, 13, [0x070603, 0.49], 0, 22)
    face.egg(x - 5, y - 11, z - 0.059, 2.81, 2, 2.11, 0xffedc7)
    face.egg(x + 4, y + 12, z - 0.057, 1.68, 1.2, 1.23, 0xb49978)
    const lid = new Studio(w, 'Веко совы')
    lid.egg(x, y, z - 0.069, r + 3.6, r + 3, 6, 0x715429, 0, 20)
    const cover = lid.finish([x, y, z - 0.069])
    cover.userData.travel = ((r + 3) * (z - 0.069)) / focal
    lids.push(cover)
  }
  face.loft(
    'v',
    [
      [1196, 139, 144, 4.73, 3],
      [1208, 129, 152, 4.689, 17],
      [1230, 127, 154, 4.64, 12],
      [1255, 134, 153, 4.59, 10],
      [1276, 145, 147, 4.61, 1],
    ],
    [0x807450, 0.88]
  )
  const owl = s.finish([127, 1308, d], (m, t) => {
    m.scale.y = 1 + 0.009 * Math.sin(t * 1.64)
  })
  articulate(s, owl, 111)
  const head = face.finish([127, 1308, d], (m, t) => {
    m.rotation.y = 0.38 * drift(t, 111, 1, 2.78, 0.18)
    m.rotation.z = 0.105 * drift(t, 111, 2, 4.32)
    m.rotation.x = 0.072 * drift(t, 111, 3, 2.26)
    const call = pulse(t % 16, 6.48, 6.94, 7.69, 8.35)
    m.rotation.x -= 0.047 * call
    for (const [i, lid] of lids.entries()) {
      const closed = Math.max(blink(t - i * 0.026, 111), 0.37 * call)
      lid.visible = closed > 0.025
      lid.scale.y = closed
      lid.position.y = lid.userData.openY + lid.userData.travel * closed
    }
  })
  head.userData.coveVoiceCue = [16, 6.84]
  for (const lid of lids) {
    lid.position.sub(head.position)
    lid.userData.openY = lid.position.y - lid.userData.travel
    lid.visible = false
    head.add(lid)
  }
  head.position.sub(owl.position)
  owl.add(head)
}
