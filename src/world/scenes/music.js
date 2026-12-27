import { BufferAttribute, CatmullRomCurve3, DynamicDrawUsage, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model, gold, cream, ink } from '../art.js'
import { rings, placeParts } from '../sculpt.js'
import { mount } from '../chorus.js'

// Pale pennon with a small dark lunule above the shawm. The ferrule and
// its leather ties interpret how the staff could ride on the instrument.
export default function (w) {
  const reed = w.resonators?.reed
  if (!reed) return
  const part = (name) => new Model(w, 1594, 759, name)
  const m = part('Древко у раструба шалмея')
  const brass = (x, y, z) =>
    color(0xcb9347).multiplyScalar(0.87 + 0.24 * Math.sin(15 * x + 5 * z) + 0.09 * Math.cos(61 * y))
  m.rod([0, -0.14, 0], [0, 0.14, 0], 0.266, 0.277, brass, 24)
  for (const d of [-1, 1]) {
    m.ring([0, d * 0.136, 0], 0.27, 0.023, cream, undefined, 26)
    m.ring([0, d * 0.08, 0], 0.27, 0.016, ink, undefined, 26)
  }
  placeParts(m, 0, [0, 0, 0], [-0.012, 0, -0.639])
  const start = m.shapes.length
  m.rod([0, 0.11, 0], [0, 2.82, 0], 0.045, 0.018, cream)
  m.rod([0, 0.12, 0], [0, 0.48, 0], 0.082, 0.062, brass)
  m.oval([0, 2.844, 0], [0.055, 0.083, 0.055], gold, [], 12)
  for (const y of [0.42, 1.96, 2.72]) {
    for (let i = 0; i < 4; i++)
      m.ring(
        [0, y + i * 0.023, 0],
        y < 1 ? 0.067 : 0.033,
        0.014,
        i === 2 ? gold : 0x683a26,
        undefined,
        10
      )
  }
  placeParts(m, start, [0, 0, 0], [0, 0, 0.284])
  const pole = mount(m, reed.parent, [2.08, 4.56, 0.249])
  pole.userData.foley = {
    profile: ['creak', 12, 0.108, 18, 1.23, 'silk'],
    point: [0, 0.3, 0],
    event: true,
  }

  // The two edges traced on atlas tile 158. Depth separates the passes
  // of the ribbon where its tail curls back over itself.
  const f = part('Вымпел с полумесяцем')
  const tilt = 0.284,
    c = Math.cos(tilt),
    s = Math.sin(tilt),
    pixels = 85,
    rows = w.cpu ? 35 : 69,
    sides = w.cpu ? 12 : 16
  const edge = (points) =>
    new CatmullRomCurve3(
      points.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'catmullrom',
      0.35
    )
  const tail = [59, 358, -0.5]
  const left = edge([
    [235, 239.4, 0],
    [216, 271, 5],
    [198, 308, 10],
    [174, 337, 6],
    [147, 348, -2],
    [124, 347, -8],
    [113, 337, -1],
    [123, 327, 5],
    [139, 318, 5],
    [135, 301, 15],
    [110, 296, 19],
    [84, 307, 11],
    [60, 324, 2],
    [62, 336, 0],
    [90, 337, -4],
    [96, 352, -4],
    [80, 361, -2],
    tail,
  ])
  const right = edge([
    [235 + pixels * 0.831 * s, 240 + pixels * 0.831 * c, 0],
    [227, 333, 1],
    [198, 349, 1],
    [169, 369, -4],
    [141, 369, -12],
    [112, 361, -15],
    [96, 352, -14],
    [104, 335, -9],
    [126, 321, -7],
    [128, 312, 2],
    [108, 313, 4],
    [88, 319, 1],
    [71, 326, -8],
    [73, 335, -7],
    [87, 345, -11],
    [86, 349, -10],
    [80, 366, -7],
    tail,
  ])
  const sections = Array.from({ length: rows }, (_, j) => {
    const u = j / (rows - 1)
    return [left.getPoint(u), right.getPoint(u)]
  })
  const projection = new Float32Array(rows * sides * 3)
  const cloth = rings(
    f,
    rows,
    sides,
    (j, a) => {
      const [top, bottom] = sections[j]
      const u = j / (rows - 1),
        across = 0.5 - 0.5 * Math.sin(a),
        face = Math.cos(a)
      const point = top.clone().lerp(bottom, across)
      const i = j * sides + Math.round((a * sides) / TAU)
      // Carry the painted crescent through to the reverse of the cloth.
      projection.set(
        [
          (1575 + point.x / 8 - 1376) / 424,
          1 - (576 + point.y / 8) / 1024,
          face ** 2 * (face > 0 ? 0.83 : 0.72),
        ],
        3 * i
      )
      const x = (point.x - 235) / pixels,
        y = (240 - point.y) / pixels,
        billow = face ** 2 * Math.sin(13 * u) * Math.min(12 * u, 1) * (1 - u)
      return [x * c + y * s, y * c - x * s, (point.z + 6 * billow + 1.4 * face * (1 - u)) / pixels]
    },
    (x, y, z, i) => {
      const a = (TAU * (i % sides)) / sides
      return color(Math.cos(a) >= 0 ? 0xcbd0bf : 0xb8bca9).multiplyScalar(
        0.94 + 0.12 * Math.cos(15 * x + 7 * y) + 0.22 * z + 0.09 * Math.sin(a)
      )
    }
  )
  cloth.setAttribute('art', new BufferAttribute(projection, 3))
  const fly = mount(f, pole, [-2.788 * s, 2.788 * c, 0])
  fly.rotation.z = tilt
  const p = fly.geometry.attributes.position.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  const stride = 3 * sides
  const anchor = pole.getWorldPosition(pole.position.clone())
  let last = 0
  w.animate.push((t, eye) => {
    if (eye && anchor.distanceToSquared(eye) > 42 ** 2) return
    const phase = (t + 4.78) % 12.7
    if (phase < last && phase < 0.3) w.cue?.('detail', pole)
    last = phase
    const gust = Math.exp(-2 * (phase - 1.47) ** 2)
    fly.rotation.y = 0.13 * Math.sin(t * 1.47) + 0.27 * gust
    for (let j = 1; j < rows; j++) {
      const u = j / (rows - 1)
      // Move the overlapping tail folds together as the broad cloth flexes.
      const slack = Math.min(u, 0.38),
        wave = t * 3.19 - 8 * slack,
        dy = slack * (0.037 + gust * 0.044) * Math.cos(wave),
        dz = slack * (0.11 + gust * 0.098 + 0.08 * reed.vibration) * Math.sin(wave)
      for (let i = j * stride; i < (j + 1) * stride; i += 3) {
        p.array[i + 1] = rest[i + 1] + dy
        p.array[i + 2] = rest[i + 2] + dz
      }
    }
    p.needsUpdate = true
    fly.geometry.computeVertexNormals()
  })
}
