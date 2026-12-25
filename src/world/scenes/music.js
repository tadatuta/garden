import { DynamicDrawUsage } from 'three'
import { color } from '../../paint.js'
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

  // A single, thin closed section tapers to a crooked, upturned tail.
  const f = part('Вымпел с полумесяцем')
  const fold = (u) => 0.115 * Math.sin(11 * u) + 0.044 * Math.sin(18 * u)
  const half = (u) => 0.419 * (1 - u) ** 1.34 + 0.068 * Math.sin(Math.PI * u) ** 4
  const mid = (u) => -0.412 + u * (0.21 * Math.sin(13 * u - 0.6) - 0.16)
  const cloth = rings(
    f,
    57,
    18,
    (j, a) => {
      const u = j / 56
      return [-1.99 * u, mid(u) + half(u) * Math.sin(a), fold(u) + 0.017 * (1 - u) * Math.cos(a)]
    },
    (x, y, z) => color(0xd5d4bd).multiplyScalar(0.96 + 0.31 * y + 0.15 * Math.cos(5.5 * x) + 0.41 * z)
  )
  f.wash(cloth, [1583, 607, 22, 15], 0.19)
  for (const sign of [-1, 1]) {
    const hem = Array.from({ length: 29 }, (_, i) => {
      const u = i / 28
      return [-1.99 * u, mid(u) + sign * half(u), fold(u)]
    })
    f.curl(
      hem,
      hem.map((_, i) => 0.014 - (0.013 * i) / 28),
      sign > 0 ? cream : 0x938261,
      48,
      5
    )
    const moon = Array.from({ length: 13 }, (_, i) => {
      const a = (i - 6) * 0.34,
        x = -0.26 - 0.094 * Math.cos(a)
      return [x, mid(0.14) + 0.119 * Math.sin(a), fold(-x / 1.99) + sign * 0.013]
    })
    f.curl(
      moon,
      moon.map((_, i) => 0.003 + 0.033 * Math.sin((Math.PI * i) / 12)),
      ink,
      20,
      8
    )
  }
  const fly = mount(f, pole, [-2.788 * Math.sin(0.284), 2.788 * Math.cos(0.284), 0])
  fly.rotation.z = 0.284
  const p = fly.geometry.attributes.position.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  const anchor = pole.getWorldPosition(pole.position.clone())
  let last = 0
  w.animate.push((t, eye) => {
    if (eye && anchor.distanceToSquared(eye) > 42 ** 2) return
    const phase = (t + 4.78) % 12.7
    if (phase < last && phase < 0.3) w.cue?.('detail', pole)
    last = phase
    const gust = Math.exp(-2 * (phase - 1.47) ** 2)
    fly.rotation.y = 0.13 * Math.sin(t * 1.47) + 0.27 * gust
    for (let i = 0; i < rest.length; i += 3) {
      const u = -rest[i] / 1.99,
        wave = t * 3.19 - 8 * u
      p.array[i + 1] = rest[i + 1] + u * (0.037 + gust * 0.044) * Math.cos(wave)
      p.array[i + 2] = rest[i + 2] + u * (0.11 + gust * 0.098 + 0.08 * reed.vibration) * Math.sin(wave)
    }
    p.needsUpdate = true
    fly.geometry.computeVertexNormals()
  })
}
