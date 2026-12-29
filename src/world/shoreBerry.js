import { TAU, color, clamp } from '../paint.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { rings, sweep } from './sculpt.js'
import { cueOffset } from './events.js'
import { pulse } from './rig.js'

// In the 39137-wide scan the white strokes fan out from a pale patch on
// the near cheek. The pointed calyx is on top, unlike the foreground fruit.
export function shoreBerry(w, u, v) {
  const m = new Model(w, u, v, 'Земляника у белой скорлупы')
  const n = w.cpu ? 72 : 128
  const point = (a, b, inset = 0) => {
    const h = Math.sin(b)
    const r = (0.843 + 0.038 * h + 0.012 * Math.sin(5 * a + b) - inset) * Math.cos(b)
    return [r * Math.sin(a) + 0.061 * h, (0.908 - inset) * h, r * Math.cos(a)]
  }
  const rind = rings(
    m,
    n / 2 + 1,
    n,
    (i, a) => point(a, Math.PI * ((2 * i) / n - 0.5)),
    (x, y, z) => {
      const shine = Math.exp(-6 * (x + 0.08) ** 2 - 7 * (y - 0.22) ** 2) * Math.max(z, 0)
      const light = 0.22 + 0.31 * y + shine + 0.055 * Math.cos(24 * x - 5 * y + 12 * z)
      return color(0x932811).lerp(color(0xf88831), clamp(light))
    }
  )
  m.wash(rind, [728.5, 264.5, 23, 23.8], 0.44)
  for (let i = 0; i < 8; i++) {
    const b = (i - 3.5) * 0.29,
      count = Math.round(25 * Math.cos(b))
    for (let j = 0; j < count; j++) {
      const a = (TAU * (j + 0.43 * i)) / count
      const t = b + 0.038 * Math.sin(j * 23 + i)
      const p = point(a, t, 0.003)
      const slant = -0.42 * Math.sin(a) + 0.08 * Math.sin(j * 8)
      m.oval(p, [0.019, 0.043, 0.009], 0xa1441f, [-t, a, slant], 8)
      m.oval(point(a, t, -0.004), [0.011, 0.029, 0.008], i % 3 ? 0xffe5a4 : 0xecc47f, [-t, a, slant], 8)
    }
  }
  const ground = terrainY(w.ground, X(u), Z(v))
  const fruit = m.place(1, 0, 1.88, ground + 0.881)
  const cap = new Model(w, u, v, 'Изогнутая плодоножка')
  for (let j = 0; j < 11; j++) {
    const a = (TAU * j) / 11,
      length = 0.41 + 0.109 * Math.sin(j * 10)
    const leaf = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        s = length * t,
        q = a + 0.28 * t * t
      const y = 0.063 * Math.sin(t * Math.PI) - s * s * 0.54 + 0.06 * t * Math.sin(j * 4)
      leaf.push([
        s * Math.sin(q),
        y,
        s * Math.cos(q),
        0.003 + 0.077 * Math.sin(Math.PI * t),
        0.014 - 0.011 * t,
      ])
    }
    sweep(
      cap,
      leaf,
      (x, y, z) => color(0x4d5322).lerp(color(0xc3c458), clamp(0.43 + z + 3 * y)),
      8,
      [0, 1, 0]
    )
  }
  cap.curl(
    [
      [0, -0.054, 0],
      [0.072, 0.186, 0.01],
      [0.26, 0.414, 0.05],
      [0.463, 0.469, 0.082],
      [0.636, 0.433, 0.138],
    ],
    [0.041, 0.026, 0.017, 0.012, 0.002],
    0x77752d,
    28,
    8
  )
  const stem = cap.place()
  fruit.add(stem)
  stem.position.set(0.061, 0.89, 0)
  const cue = [23, 8.6]
  stem.userData.foley = {
    key: 'rivers/calyx',
    profile: ['brush', 5.4, 0.053, cue[0], 1.18],
    point: [0.27, 0.41, 0.05],
    cue,
  }
  w.animate.push((t) => {
    const phase = cueOffset(t, cue, 0.36)
    const lift = pulse(phase, -0.36, 0.13, 0.32, 1.94)
    stem.rotation.y = 0.081 * Math.sin((t * TAU) / 23) - lift * 0.24
    stem.rotation.z = 0.044 * lift * Math.cos(phase * 9)
  })
  return fruit
}
