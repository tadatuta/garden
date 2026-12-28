import { fitEggPalm } from './eggPalm.js'
import { fitEggShadow } from './eggShadow.js'
import { fitEggRim } from './eggRim.js'
import { fitEggProfile } from './eggProfile.js'
import { fitRecliningFigure } from './eggReclining.js'
import { plant } from './acting.js'
import { pivot } from './rig.js'
import { lowerValve } from './scenes/mussel.js'
import { point } from '../cove/studio.js'
import * as T from 'three'
import { Model, ink, blue, coral, pink, ivory, gold, cream, brown } from './art.js'
import { base, X, Z } from './map.js'
import { radial } from '../forms.js'
import { blade } from '../land.js'
import { color, TAU } from '../paint.js'
import { person } from './people.js'

import { splitShell } from './eggshell.js'
import { tit } from './tit.js'
const red = 0xa33121,
  leaf = 0x576527
// Thick, hollow ovoid with a real aperture. Local +Z points through the opening.
export function husk(m, pos, dims, c, opening, tilt, box, ragged = 0, egg = false) {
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
  let surface
  for (const inner of [false, true]) {
    const g = new T.SphereGeometry(1, cols, rows)
    if (!inner) surface = g
    const p = g.attributes.position
    const idx = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * (cols + 1) + i
        p.setXYZ(k, ...point((TAU * i) / cols, j / rows, inner))
        if (j && i) idx.push(k - cols - 2, k - 1, k - cols - 1, k - cols - 1, k - 1, k)
      }
    // The concave lining faces the occupants through the fracture.
    if (inner && egg) idx.reverse()
    g.setIndex(idx)
    g.computeVertexNormals()
    m.ink(g, (x, y, z, i) => {
      const t = Math.floor(i / (cols + 1)) / rows,
        phi = (TAU * (i % (cols + 1))) / cols
      const streak = 0.5 + 0.5 * Math.cos(phi * 17 + 1.47 * t)
      if (inner && egg) {
        // Tiles 167–168: a narrow light lip gives way to warm umber.
        const light = Math.exp(-t * 10) * (0.78 + 0.16 * streak)
        return color(0x3a2a21)
          .lerp(color(0xa67a4e), 0.39 * (1 - t) + 0.09 * streak)
          .lerp(color(c), light)
      }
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
  if (egg) return surface
  for (let i = 0; i < 17; i++) {
    const path = Array.from({ length: 14 }, (_, j) =>
      point((TAU * i - (1.47 * j) / 29) / 17, j / 29, true)
    )
    m.curl(path, [0.013, 0.036, 0.028, 0.01, 0.002], color(c).lerp(color(cream), 0.39), 27, 7)
  }
  return surface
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
  // The seeded skin is modelled directly, outside Model.oval. The
  // equator and the lower lobe share a slightly dropped contact sphere.
  g.interior = { centre: [x, y - 0.092 * r, z], radius: 0.992 * r }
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
export function glassFilm(w) {
  // A thin Fresnel film lets the figures and the water show through the globe.
  return (w.film ??= new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: w.uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec3 n,p;void main(){
 vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform sampler2D strokes;uniform vec3 sun; varying vec3 n,p;
 void main(){vec3 v=normalize(cameraPosition-p);vec3 h=normalize(n);float a=1.-abs(dot(v,h));
 float refl=pow(max(0.,dot(reflect(-v,h),sun)),22.);
 float scratch=texture2D(strokes,vec2(p.x+p.z,p.y-p.z)*.293).r;
 vec3 c=mix(vec3(.68,.854,.867),vec3(1.,.916,.72),refl+.46*pow(a,3.));
 gl_FragColor=vec4(c,.061+.6*refl+.68*pow(a,4.)+.069*(scratch-.44));}`,
  }))
}

export function glass(w, u, v, y, r, cap = false) {
  const o = new T.Mesh(new T.SphereGeometry(r, 48, 32, 0, TAU, 0, cap ? 1.62 : Math.PI), glassFilm(w))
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
export function crackedEgg(w) {
  const u = 898,
    v = 689
  const m = new Model(w, u, v, 'Треснувшее яйцо')
  const surface = husk(
    m,
    [0, 2.27, 0],
    [3.34, 3.2, 3.12],
    0xeee2c3,
    0.831,
    -0.34,
    [854, 639, 100, 107],
    0.18,
    true
  )
  const lining = m.shapes.find((g) => g !== surface && g.type === 'SphereGeometry')
  splitShell(m, surface)
  const shell = m.place(1, 0)
  w.block(X(u), Z(v) - 1, 1.98)
  fitEggPalm(w, person(w, 884, 702, 1.84, 0.38, 'open', 0, shell.position.y + 0.1), shell)
  const kneeling = person(w, 909, 703, 3.43, -0.34, 'kneel', 1, base(909, 703) + 0.02)
  fitEggRim(w, kneeling, shell, lining)
  fitEggProfile(w, person(w, 897, 708, 2.54, -1.79, 'stand', 1, shell.position.y + 0.1), shell)
  fitEggShadow(w, person(w, 881, 715, 1.84, 1.16, 'sit', 0, shell.position.y + 0.1), shell)
  fitRecliningFigure(w, person(w, 899, 716, 1.84, 0, 'open', 1, undefined, -Math.PI / 2), shell)
  tit(w)
}
export function mussel(w) {
  lowerValve(w)
  const bearer = person(w, 716, 746, 2.13, -1.571, 'bend', 1)
  bearer.actor.bearingShell = true
  // The visible hip lies on the nacre. The near leg extends past the lip;
  // the far knee rises while the two feet turn up at different angles.
  const passenger = person(
    w,
    767,
    754,
    1.78,
    0,
    'stand',
    2,
    base(729, 746) + 2.295,
    -Math.PI / 2,
    Math.PI / 2
  )
  passenger.rotateOnWorldAxis(new T.Vector3(0, 0, 1), 0.018)
  passenger.scale.y = 2.52
  passenger.position.x = X(729) + 3.72
  passenger.position.z = Z(746) + 0.81
  const a = passenger.actor
  a.carrier = true
  const { b, body } = a
  const [nearArm, farArm] = body.arms
  const { shoulder, elbow, wrist, id, finger } = nearArm
  const valve = w.scene.getObjectByName('Две створки мидии')
  const inverse = new T.Matrix4()
  const bindFrame = new T.Matrix4()
  const gripFrame = new T.Matrix4()
  const forward = new T.Vector3().fromArray(wrist).sub(new T.Vector3().fromArray(elbow)).normalize()
  const palm = new T.Vector3(1, 0, 0.18)
  const across = new T.Vector3()
  palm.addScaledVector(forward, -palm.dot(forward)).normalize().applyAxisAngle(forward, 0.07)
  bindFrame.makeBasis(forward, palm, across.crossVectors(forward, palm)).invert()
  const lip = new T.Vector3()
  const anchor = new T.Vector3()
  const heel = new T.Vector3()
  const end = new T.Vector3()
  const dir = new T.Vector3()
  const inward = new T.Vector3()
  let lid
  ;(w.afterHands ??= []).push((t) => {
    if (a.last !== t) return
    inverse.copy(passenger.matrixWorld).invert()
    for (const { hip, knee, ankle, thigh, d } of body.legs) {
      const near = d < 0
      heel.set(near ? 3.53 : 3.13, near ? 2.32 : 2.57, near ? 1.04 : 0.32)
      heel.applyMatrix4(valve.matrixWorld).applyMatrix4(inverse)
      pivot(
        b[thigh + 2],
        b[0],
        ankle,
        near ? 0.67 : 0.55,
        d * 0.17,
        d * 0.07,
        heel.x - ankle[0],
        heel.y - ankle[1],
        heel.z - ankle[2]
      )
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], near ? [0.13, 0, 1] : [0.26, 0, 1])
    }
    // The second arm is hidden in the painting. Rest it inside the hollow.
    heel.set(1.22, 2.07, 0.04).applyMatrix4(valve.matrixWorld).applyMatrix4(inverse)
    pivot(
      b[farArm.id + 2],
      b[0],
      farArm.wrist,
      0.47,
      -0.22,
      0.17,
      heel.x - farArm.wrist[0],
      heel.y - farArm.wrist[1],
      heel.z - farArm.wrist[2]
    )
    b[farArm.finger].copy(b[farArm.id + 2])
    plant(
      b,
      farArm.id,
      farArm.shoulder,
      farArm.elbow,
      farArm.wrist,
      b[2],
      b[farArm.id + 2],
      [1, 0, -0.23]
    )
    if (!lid) {
      lid = valve.getObjectByName('Верхняя створка мидии')
      if (!lid) return
      // The twenty-fourth row is the turn from the convex face to the lip.
      lip.fromBufferAttribute(lid.geometry.attributes.position, 24 * 73 + 28)
    }
    // Four fingers follow the outside of the upper rim through its lift.
    // The thumb sits below them and the elbow remains behind the palm.
    anchor
      .copy(lip)
      .add(end.set(0.046, -0.165, 0.118))
      .applyMatrix4(lid.matrixWorld)
      .applyMatrix4(inverse)
    dir.set(-0.24, 0.96, -0.18).transformDirection(lid.matrixWorld).transformDirection(inverse)
    inward.set(0, 0, -1).transformDirection(lid.matrixWorld).transformDirection(inverse)
    inward.addScaledVector(dir, -inward.dot(dir)).normalize()
    gripFrame.makeBasis(dir, inward, across.crossVectors(dir, inward)).multiply(bindFrame)
    end.fromArray(wrist).applyMatrix4(gripFrame)
    b[id + 2].copy(gripFrame).setPosition(anchor.sub(end))
    b[finger].copy(b[id + 2])
    plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], [0.55, 0, 1])
  })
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
  crackedEgg(w)
  mussel(w)
  bubble(w)
}
export { cherryPool, bubble }
