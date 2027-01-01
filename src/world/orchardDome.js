import { color } from '../paint.js'
import { Mesh, SphereGeometry, Vector3 } from 'three'
import { glassFilm } from './fruits.js'
import { Model, cream, ivory } from './art.js'
import { base, X, Z } from './map.js'

export function orchardDome(w) {
  const height = 2.12
  const r = 1.57
  const y = base(1139, 612) + 1.62
  const film = new SphereGeometry(1, w.cpu ? 36 : 60, w.cpu ? 18 : 32, 0, 2 * Math.PI, 0, Math.PI / 2)
  film.scale(r, height, r)
  const dome = new Mesh(film, glassFilm(w))
  dome.name = 'Стеклянный колпак в саду'
  dome.position.set(X(1139), y, Z(612))
  w.after.push(() => w.scene.add(dome))
  const m = new Model(w, 1139, 612, 'Обод колпака и шипы')
  for (const side of [-1, 1]) {
    m.curl(
      [
        [side * 1.39, -2.32, -0.28],
        [side * 1.29, -0.95, -0.18],
        [side * 1.5, -0.43, -0.06],
        [side * r, 0, 0],
      ],
      [0.127, 0.089, 0.056, 0.036],
      0x4e4a2d,
      17,
      7
    )
  }
  m.ring([0, 0, 0], r, 0.009, cream, [Math.PI / 2, 0, 0], 72)
  for (const [a, b, c] of [
    [0.51, 0.81, 0.584],
    [0.19, 0.43, 1.79],
    [0.67, 1.01, -0.82],
  ]) {
    const path = Array.from({ length: 11 }, (_, i) => {
      const t = a + (b - a) * i * 0.1
      return [Math.sin(t) * Math.sin(c) * r, Math.cos(t) * height, Math.sin(t) * Math.cos(c) * r]
    })
    m.curl(
      path,
      path.map((_, i) => 0.001 + 0.006 * r * Math.sin(i * 0.314)),
      ivory
    )
  }

  const silver = color(0xede7c3)
  const lower = color(0x43798b)
  const bead = m.oval(
    [0.036, height + 0.126, 0],
    [0.168, 0.145, 0.154],
    (x, y, z) => lower.clone().lerp(silver, 0.41 + 1.94 * (y - height - 0.13) + 0.98 * z - 0.65 * x),
    [0.03, 0, -0.32],
    22
  )
  m.wash(bead, [1151, 544, 8, 7], 0.28)
  m.oval([-0.044, height + 0.19, 0.114], [0.034, 0.012, 0.008], ivory, [0.2, 0, 0.67], 9)
  const bark = (x, y, z) =>
    color(0x362616).lerp(silver, Math.max(0, 0.88 - 0.53 * x + 0.11 * Math.sin(32 * y + 16 * z)))
  const joint = [0.54, 2.53, 0.009]
  const upper = m.curl(
    [
      [0.1, 2.35, 0],
      joint,
      [1.38, 2.77, -0.09],
      [1.74, 3.18, -0.14],
      [1.59, 3.54, -0.09],
      [1.43, 3.46, -0.055],
    ],
    [0.024, 0.022, 0.016, 0.012, 0.008, 0.002],
    bark,
    36,
    7
  )
  const outer = m.curl(
    [
      joint,
      [1.06, 2.45, 0.11],
      [1.64, 1.98, 0.33],
      [2, 1.16, 0.58],
      [1.88, 0.22, 0.79],
      [1.36, -0.31, 0.86],
    ],
    [0.015, 0.012, 0.009, 0.009, 0.007, 0.002],
    (x, y) => color(0x3c3820).lerp(silver, 0.39 + 0.36 * Math.cos(y * 6)),
    45,
    6
  )
  // Pick a complete cross section so even the short thorns stay attached
  // when the mobile path has fewer rings.
  function prickles(g, sides, tips) {
    const p = g.attributes.position
    const rays = w.cpu ? 4 : sides
    const rows = p.count / (rays + 1) - 1
    for (const [fraction, dx, dy, dz] of tips) {
      const offset = Math.round(rows * fraction) * (rays + 1)
      const root = new Vector3()
      for (let i = 0; i < rays; i++) root.add(new Vector3().fromBufferAttribute(p, offset + i))
      root.divideScalar(rays)
      m.rod(root.toArray(), [root.x + dx, root.y + dy, root.z + dz], 0.014, 0.001, cream, 6)
    }
  }
  prickles(upper, 7, [
    [0.13, 0.041, 0.12, 0.025],
    [0.36, 0.08, 0.14, 0.027],
    [0.68, 0.14, 0.1, -0.008],
  ])
  prickles(outer, 6, [
    [0.47, 0.15, 0.03, 0.01],
    [0.77, 0.11, -0.05, 0.01],
    [0.92, -0.06, 0.12, 0.03],
  ])
  m.place(1, 0, 1.57, y)
}
