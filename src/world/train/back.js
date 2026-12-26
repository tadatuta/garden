import * as T from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// Draw the two fruits in head coordinates, with a hollow under the stalk
// and a stroke of light on the outward cheek of each cherry.
function cherry(m, x, y, z, r, red) {
  const dye = color(red)
  const light = color(0xffdfae)
  rings(
    m,
    14,
    20,
    (j, angle) => {
      const t = Math.PI * (j / 13 - 0.5)
      const width = r * Math.cos(t) * (1 + 0.13 * Math.sin(t))
      const height = Math.sin(t) - 0.22 * Math.exp(-((13 - j) ** 2) / 2)
      return [x + width * Math.sin(angle), y + r * height, z + width * Math.cos(angle)]
    },
    (u, v, w) => {
      const h = (v - y) / r
      const spot = ((u - x) / r - 0.77) ** 2 + (h - 0.54) ** 2 + ((w - z) / r - 0.45) ** 2
      return dye
        .clone()
        .multiplyScalar(0.88 + 0.28 * h)
        .lerp(light, 0.94 * Math.exp(-32 * spot))
    }
  )
}

function cherries(w, a) {
  const m = new Model(w, a.u, a.v, 'Две вишни за ухом')
  // The hook enters the hair above the ear, curls back and forks.
  const fork = [0.71, 0.81, 0.23]
  m.curl(
    [[0.48, 0.66, 0.25], [0.58, 0.79, 0.3], [0.72, 0.93, 0.24], [0.79, 0.87, 0.18], fork],
    [0.033, 0.026, 0.022, 0.031],
    0x84632c,
    19,
    7
  )
  m.curl(
    [fork, [0.73, 0.62, 0.36], [0.78, 0.46, 0.45], [0.765, 0.31, 0.47]],
    [0.026, 0.014, 0.022],
    0x92913d,
    13,
    6
  )
  m.curl(
    [fork, [0.84, 0.7, 0.18], [0.91, 0.56, 0.11], [0.905, 0.44, 0.12]],
    [0.024, 0.015, 0.022],
    0x6d7229,
    12,
    6
  )
  cherry(m, 0.765, 0.19, 0.47, 0.17, 0xc63322)
  cherry(m, 0.905, 0.32, 0.12, 0.185, 0x931b2d)
  const leaf = [
    [...fork, 0.012, 0.009],
    [0.75, 0.87, 0.1, 0.083, 0.027],
    [0.78, 0.9, -0.07, 0.119, 0.037],
    [0.74, 0.94, -0.24, 0.067, 0.021],
    [0.64, 1.04, -0.41, 0.002, 0.001],
  ]
  sweep(m, leaf, (x, y) => color(y > 0.91 ? 0x829339 : 0x495929), 10, [1, 0, 0])
  m.curl(
    leaf.map(([x, y, z, , d]) => [x + d, y, z]),
    [0.015, 0.009, 0.002],
    0xc5ac50,
    15,
    5
  )

  const sprig = m.mesh(w.flesh)
  const g = sprig.geometry
  g.applyMatrix4(a.b[28])
  bind(g, a.body.face.slot)
  const art = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  sprig.name = m.name
  sprig.onBeforeRender = a.o.onBeforeRender
  a.o.add(sprig)
}

export function back(w, a) {
  const { b } = a
  // High cheeks, a narrow chin and copper hair swept away from the ear.
  b[27].elements.splice(0, 8, 0.39, -0.24, 0.48, 0.39, 0.36, -0.21, 0.43, -0.31)
  b[30].fromArray([
    0.32, -0.73, 0.8, 0.37, 0.48, -0.28, 0.52, 0.66, -0.16, 0.69, -0.43, 0.48, -0.25, 0.94, -0.42, 0.28,
  ])
  b[31].elements.splice(0, 7, 0.37, -0.48, -0.55, 0.41, -0.38, -0.62, 0.45)
  a.o.name = 'Всадница с вишнями'
  // Lift her chin towards the shoulder he turns over, then answer his chuckle.
  a.character = {
    name: a.o.name,
    cue: [17.9, 5.31],
    look: 0.21,
    pitch: -0.89,
    brace: 0.32,
    clutch: 0.52,
    breath: 3.63,
    voice: 'laugh',
    rate: 1.08,
  }
  cherries(w, a)
}
