import { point } from '../cove/studio.js'
import * as T from 'three'
import { Model, ink, blue, teal, coral, pink, ivory, gold, cream, brown } from './art.js'
import { base, X, Z } from './map.js'
import { radial } from '../forms.js'
import { blade } from '../land.js'
import { color, TAU } from '../paint.js'
import { person } from './people.js'

import { bird } from './fauna.js'
const red = 0xa33121,
  leaf = 0x576527
// Thick, hollow ovoid with a real aperture. Local +Z points through the opening.
export function husk(m, pos, dims, c, opening, tilt, box, ragged = 0) {
  // Turn back the lip to show a lighter, ridged inner lining. Both
  // surfaces follow the same torn edge, including the hollows between ribs.
  const cols = 104,
    rows = 40
  const point = (a, t, inner) => {
    const theta =
      opening + t * (Math.PI - opening) + ragged * Math.cos(7 * a) * Math.sin(11 * a) * Math.exp(-12 * t)
    const v = Math.sin(theta)
    const rib = (0.5 + 0.5 * Math.cos(17 * a + 1.47 * t)) ** 6
    const depth = 1 - (inner ? 0.046 : 0) + (0.012 + rib * (inner ? 0.031 : 0.016)) * v
    const px = -Math.cos(a) * v * dims[0] * depth,
      py = -Math.sin(a) * v * dims[1] * depth,
      pz = Math.cos(theta) * dims[2] * depth
    return [
      pos[0] + px * Math.cos(tilt) + pz * Math.sin(tilt),
      pos[1] + py,
      pos[2] + pz * Math.cos(tilt) - px * Math.sin(tilt),
    ]
  }
  for (const inner of [false, true]) {
    const g = new T.SphereGeometry(1, cols, rows)
    const p = g.attributes.position
    const idx = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * (cols + 1) + i
        p.setXYZ(k, ...point((TAU * i) / cols, j / rows, inner))
        if (j && i) idx.push(k - cols - 2, k - 1, k - cols - 1, k - cols - 1, k - 1, k)
      }
    g.setIndex(idx)
    g.computeVertexNormals()
    m.ink(g, (x, y, z, i) => {
      const t = Math.floor(i / (cols + 1)) / rows,
        phi = (TAU * (i % (cols + 1))) / cols
      const streak = 0.5 + 0.5 * Math.cos(phi * 17 + 1.47 * t)
      return color(c)
        .lerp(
          color(cream),
          inner ? 0.16 + 0.24 * Math.exp(-t * 11) + 0.12 * streak ** 7 : 0.06 * streak ** 6
        )
        .multiplyScalar(inner ? 1.09 - 0.39 * t : 0.95 + 0.13 * streak)
    })
    if (!inner && box) m.wash(g, box, 0.74)
    const rim = Array.from({ length: cols + 1 }, (_, i) => point((TAU * i) / cols, 0, inner))
    m.curl(
      rim,
      rim.map(() => (inner ? 0.033 : 0.062)),
      color(c).lerp(color(cream), inner ? 0.57 : 0.13),
      220,
      8
    )
  }
  const lip = new T.PlaneGeometry(1, 1, cols, 1)
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j < 2; j++)
      lip.attributes.position.setXYZ(i + j * (cols + 1), ...point((TAU * i) / cols, 0, !!j))
  lip.computeVertexNormals()
  m.ink(lip, color(c).lerp(color(cream), 0.38))
  for (let i = 0; i < 17; i++) {
    const path = Array.from({ length: 14 }, (_, j) =>
      point((TAU * i - (1.47 * j) / 29) / 17, j / 29, true)
    )
    m.curl(path, [0.013, 0.036, 0.028, 0.01, 0.002], color(c).lerp(color(cream), 0.39), 27, 7)
  }
}
export function bramble(m, x, y, z, r, c = blue, n = 73) {
  m.oval([x, y, z], [0.81 * r, 0.92 * r, 0.82 * r], ink, [], 17)
  for (let i = 0; i < n; i++) {
    const a = i * 2.399,
      b = Math.acos(1 - (2 * (i + 0.5)) / n),
      k = (r * 2.08) / Math.sqrt(n)
    const u = Math.cos(a) * Math.sin(b),
      v = Math.cos(b),
      d = Math.sin(a) * Math.sin(b)
    m.oval(
      [x + u * 0.83 * r, y + v * 0.97 * r, z + d * 0.83 * r],
      [k, k * 1.12, k],
      color(c).multiplyScalar(0.61 + 0.26 * (v + 1) + 0.13 * Math.sin(a)),
      [],
      10
    )
  }
}
export function berry(m, x, y, z, r, n = 144) {
  // Each achene sits inside a depression in the actual skin. Work in
  // unit directions to avoid a seam in the pits at the back of the fruit.
  const seeds = Array.from({ length: n }, (_, i) => {
    const a = 2.399963 * i,
      v = 1 - (2 * (i + 0.5)) / n,
      side = Math.sqrt(1 - v * v)
    return [Math.cos(a) * side, v, Math.sin(a) * side, a]
  })
  const body = (u, v, d) => 1 - 0.105 * v + 0.028 * Math.sin(u * 6 + d * 2) * Math.cos(v * 5)
  const radius = n > 200 ? 1 : 1.18
  const g = new T.SphereGeometry(1, m.world.cpu ? 184 : 260, m.world.cpu ? 106 : 152)
  const p = g.attributes.position
  const mask = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      d = p.getZ(i)
    let near = 8
    for (const [a, b, c] of seeds) {
      if (Math.abs(v - b) > 0.19) continue
      const q = (a - u) ** 2 + 0.59 * (b - v) ** 2 + (d - c) ** 2
      if (q < near) near = q
    }
    const t = near / (0.00282 * radius * radius),
      pit = Math.exp(-t),
      lip = Math.exp(-((t - 2.04) ** 2) * 0.37)
    const size = r * (body(u, v, d) - 0.033 * pit + 0.006 * lip)
    p.setXYZ(i, x + u * size, y + 1.09 * v * size, z + size * d)
    mask.push(1 - 0.41 * pit + 0.095 * lip + 0.048 * Math.sin(u * 31 + v * 16))
  }
  g.computeVertexNormals()
  m.ink(g, (a, b, c, i) =>
    color(0x9b1d12)
      .lerp(color(0xf56128), 0.37 + (0.255 * (b - y)) / r)
      .multiplyScalar(mask[i])
  )
  m.wash(g, [998, 898, 51, 59], 0.235)
  for (const [i, [u, v, d, a]] of seeds.entries()) {
    const size = r * (body(u, v, d) - 0.014)
    const center = [x + u * size, y + 1.09 * v * size, z + d * size]
    const tint = i % 4 ? 0xf3b053 : 0xeb8b32
    const seed = m.oval(
      [0, 0, 0],
      [0.021 * r * radius, 0.044 * r * radius, 0.017 * r],
      (x, y, z) => color(tint).multiplyScalar(0.84 + (0.21 * (y + z)) / (0.045 * r)),
      [],
      13
    )
    const pos = seed.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const k = pos.getY(j) / (0.044 * r * radius)
      pos.setX(j, pos.getX(j) * (0.92 - 0.38 * k))
    }
    seed.computeVertexNormals()
    seed
      .rotateZ(0.23 * Math.sin(5 * a))
      .rotateX(-Math.asin(v))
      .rotateY(Math.PI / 2 - a)
      .translate(...center)
  }
  radial(11, (dx, dz, a) => blade(m, x, y - 0.91 * r, z, a, r * 1.61, 0.147 * r, 0.083 * r, leaf))
  m.curl(
    [
      [x, y - r, z],
      [x - 0.681 * r, y - 0.98 * r, z + 0.75 * r],
      [x - 1.49 * r, y - 0.84 * r, z + 1.48 * r],
    ],
    [0.119 * r, 0.062 * r, 0.023 * r],
    leaf
  )
}
export function thorn(m, x, y, z, s) {
  for (let j = 0; j < 8; j++) {
    const a = j * 2.399,
      u = Math.sin(a) * s,
      z0 = Math.cos(a) * s
    const h = s * (0.62 + 0.46 * Math.sin(a * 1.51))
    m.curl(
      [
        [x, y, z],
        [x + 0.18 * u, y + h * 0.71, z + 0.19 * z0],
        [x + 0.47 * u, y + h, z + 0.46 * z0],
        [x + u, y + 0.76 * h, z + z0],
      ],
      [0.037 * s, 0.028 * s, 0.016 * s, 0.002],
      leaf,
      13,
      6,
      0.024
    )
    for (let i = 0; i < 9; i++) {
      const t = i / 15
      m.oval(
        [x + u * (0.41 + t), y + h * (1 - t * 0.34), z + z0 * (0.45 + t)],
        [0.041 * s, 0.105 * s, 0.03 * s],
        i % 3 ? leaf : 0x9b9c4e,
        [0.2, a, (-1) ** i * 0.82],
        7,
        0.036
      )
    }
    if (j % 2 === 1) m.oval([x + u, y + 0.74 * h, z + z0], [0.093 * s, 0.11 * s, 0.084 * s], red, [], 11)
  }
}
export function glass(w, u, v, y, r, cap = false) {
  // A thin Fresnel film lets the figures and the water show through the globe.
  const o = new T.Mesh(
    new T.SphereGeometry(r, 48, 32, 0, TAU, 0, cap ? 1.62 : Math.PI),
    (w.film ??= new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: w.uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 n,p;void main(){
 vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `uniform sampler2D strokes; varying vec3 n,p;
 void main(){vec3 v=normalize(cameraPosition-p);vec3 h=normalize(n);float a=1.-abs(dot(v,h));
 float refl=pow(max(0.,dot(reflect(-v,h),normalize(vec3(-.56,.68,.4)))),22.);
 float scratch=texture2D(strokes,vec2(p.x+p.z,p.y-p.z)*.293).r;
 vec3 c=mix(vec3(.68,.854,.867),vec3(1.,.916,.72),refl+.46*pow(a,3.));
 gl_FragColor=vec4(c,.061+.6*refl+.68*pow(a,4.)+.069*(scratch-.44));}`,
    }))
  )
  o.position.set(X(u), y, Z(v))
  w.after.push(() => w.scene.add(o))
  const m = new Model(w, u, v, 'Блик на стекле')
  for (const [a, b, c] of [
    [0.51, 0.81, 0.584],
    [0.19, 0.43, 1.79],
    [0.67, 1.01, -0.82],
  ]) {
    const path = Array.from({ length: 11 }, (_, i) => {
      const t = a + (b - a) * i * 0.1
      return [Math.sin(t) * Math.sin(c) * r, Math.cos(t) * r, Math.sin(t) * Math.cos(c) * r]
    })
    m.curl(
      path,
      path.map((_, i) => 0.005 + 0.008 * r * Math.sin(i * 0.314)),
      ivory
    )
  }
  if (cap) m.ring([0, -0.048 * r, 0], r, 0.018, cream)
  m.place(1, 0, 0, y)
}
function cherryPool(w) {
  // Register the same sculptures in the reference camera and at landscape scale.
  function bank(u, v, h, scale, x, y, d) {
    const group = new T.Group()
    group.scale.setScalar(scale)
    group.position.set(X(u), h, Z(v)).addScaledVector(point(x, y, d), -scale)
    w.scene.add(group)
    return group
  }
  w.banks = {
    glass: bank(563, 773, base(563, 773) + 4.93, 3.61, 696, 1482, 4.45),
    fruit: bank(705, 665, 0.53, 4.15, 1591, 1267, 5.24),
  }
  w.block(X(705), Z(665), 1.49)
  w.block(X(797), Z(649), 3.03)
  const m = new Model(w, 797, 649, 'Ветви над плодом')
  thorn(m, -0.91, 5.24, 1, 1.79)
  bramble(m, 0.764, 4.91, 2.26, 0.46)
  m.oval([3.15, 2.13, 1.063], [0.604, 1.083, 1.181], 0x965745, [0, 0.42, 0], 24)
  m.ring([3.256, 2.13, 1.233], 0.955, 0.053, pink, [0, 1.079, 0])
  m.curl(
    [
      [3.32, 2.04, 1.21],
      [4.04, 1.72, 1.67],
      [4.84, 1.541, 1.91],
      [5.331, 1.956, 2],
    ],
    [0.313, 0.241, 0.133, 0.033],
    cream
  )
  m.place(1, 0, 0, 0)
  for (let j = 0; j < 7; j++)
    person(w, 688 + 11 * j, 624 - 6 * Math.sin(j), 1.31, j * 0.74, j % 2 ? 'lift' : 'swim', j % 3, -0.669)
}
function shell(w) {
  const u = 898,
    v = 689
  const m = new Model(w, u, v, 'Треснувшее яйцо')
  husk(m, [0, 2.27, 0], [3.34, 3.2, 3.12], 0xe2cca3, 1.05, -0.34, [854, 639, 100, 107], 0.18)
  m.oval([0.12, 2.02, -0.74], [2.62, 2.311, 1.87], 0x6e4d35)
  for (let i = 0; i < 13; i++) {
    const a = i * 0.483
    const p = Array.from({ length: 9 }, (_, j) => {
      const t = 1.08 + j * 0.129,
        b = a + 0.071 * Math.sin(i + j * 3.89)
      return [
        3.36 * Math.sin(t) * Math.sin(b - 0.34),
        2.27 + 3.21 * Math.cos(b) * Math.sin(t),
        3.16 * Math.cos(t),
      ]
    })
    m.curl(
      p,
      p.map((_, i) => 0.026 - i * 0.0029),
      brown,
      12,
      5
    )
  }
  for (const sign of [-1, 1]) {
    m.curl(
      [
        [sign * 1.91, 3.49, 0],
        [sign * 2.12, 5.57, 0.11],
        [sign * 1.34, 7.22, 0.18],
        [sign * 0.47, 7.79, 0.21],
      ],
      [0.271, 0.14, 0.056, 0.011],
      cream
    )
    for (let k = 0; k < 78; k++) {
      const a = k * 2.399,
        t = Math.acos(1 - (2 * (k + 0.5)) / 78),
        x = Math.cos(a) * Math.sin(t),
        z = Math.sin(a) * Math.sin(t)
      m.rod(
        [sign * 0.47 + x * 0.51, 7.79 + Math.cos(t) * 0.52, 0.21 + z * 0.51],
        [sign * 0.47 + x * 0.94, 7.79 + Math.cos(t) * 0.97, 0.21 + z * 0.94],
        0.103,
        0.003,
        sign > 0 ? cream : blue,
        6
      )
    }
  }
  m.place(1, 0)
  w.block(X(u), Z(v) - 1, 1.98)
  for (const [dx, dz, pose, a] of [
    [-14, 13, 'lift', 0.66],
    [11, 14, 'bend', -1.07],
    [-1, 19, 'sit', -0.48],
    [-17, 26, 'sit', 1.46],
    [1, 27, 'open', 1.29],
  ]) {
    person(w, u + dx, v + dz, 1.84, a, pose, dx < 0 ? 0 : 2)
  }
  const b = new Model(w, 831, 707, 'Синица у скорлупы')
  bird(b, 0xe8c34a, teal, ink, 'jay')
  b.oval([0.563, 1, 0.048], [0.18, 0.186, 0.16], ink)
  b.oval([0.581, 0.97, 0.18], [0.12, 0.117, 0.042], ivory)
  b.place(2.33, 0.06, 1.04)
}
function mussel(w) {
  const m = new Model(w, 729, 746, 'Две створки мидии')
  for (const d of [-1, 1]) {
    const g = m.oval(
      [0, 2.94 + d * 0.64, 0],
      [3.275, d > 0 ? 0.87 : 0.64, 1.63],
      0x252729,
      [0, 0, d * 0.154],
      34
    )
    m.wash(g, d > 0 ? [679, 698, 100, 38] : [679, 731, 100, 28], 0.88)
    m.oval([0, 2.94 + d * 0.37, 0.111], [3.24, 0.52, 1.65], d > 0 ? ink : 0x615548, [0, 0, d * 0.154], 32)
    for (let k = 0; k < 24; k++) {
      const a = k * 0.28
      m.curl(
        [
          [-2.96, 2.95, d * 0.03],
          [-1, 2.94 + d * (0.69 + 0.57 * Math.cos(a)), 1.45 * Math.sin(a)],
          [1.11, 2.94 + d * (0.81 + 0.72 * Math.cos(a)), 1.51 * Math.sin(a)],
          [3.13, 2.94 + d * 0.984, 0],
        ],
        [0.019, 0.023, 0.012, 0.003],
        k % 3 ? teal : ink,
        14,
        5
      )
    }
  }
  m.place(1, 0.02)
  person(w, 716, 746, 2.13, -1.571, 'bend', 1)
  person(w, 767, 754, 1.78, 0, 'stand', 2, base(729, 746) + 3.09, -0.09, 1.49)
  w.block(X(716), Z(746), 0.61)
}
function bubble(w) {
  const u = 563,
    v = 773,
    y = base(u, v)
  const m = new Model(w, u, v, 'Стеклянный шар на плоде')
  m.wash(m.oval([0, 1.02, 0], [2.81, 1.87, 2.23], 0xb65b48, [], 32), [521, 721, 77, 73], 0.76)
  m.rod([1.21, 1.16, 0], [5.51, 1.18, 0], 0.83, 0.792, 0x877a61)
  m.rod([5.54, 1.18, 0], [5.55, 1.18, 0], 0.74, 0.72, ink)
  m.ring([5.571, 1.18, 0], 0.813, 0.033, ivory, [0, 1.57, 0])
  for (let k = 0; k < 33; k++) {
    const a = k * 2.399,
      t = k * 0.114
    m.oval(
      [-1.89 - t * 0.427 + Math.cos(a) * 0.769, 0.61 + t * 0.641, Math.sin(a) * 0.8],
      [0.216, 0.731, 0.112],
      k % 3 ? 0xb65b48 : pink,
      [0.261, a, 1.031],
      11,
      0.054
    )
  }
  m.ring([0, 2.421, 0], 1.851, 0.08, cream)
  m.place(1, 0, 2.11)
}
export function fruits(w) {
  cherryPool(w)
  shell(w)
  mussel(w)
  bubble(w)
}
