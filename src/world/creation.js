import { foot } from './extremities.js'
import { Leaves, treeCrown, terrainY } from './grove.js'
import { meetingScale, meetingU, X, Z, base } from './map.js'
import { vineBirds } from './pond/bank.js'
import { seat, drape } from './seat.js'
import { adam } from './adam.js'
import { eve } from './eve.js'
import { creator } from './creator.js'
import { rings } from './sculpt.js'
import * as T from 'three'
import { sitter } from './sitters.js'
import { tableau } from './acting.js'
import { attach, assign, creationSlots, pivot, pulse } from './rig.js'
import { portrait } from './portrait.js'
import { Study, Model, cream, gold } from './art.js'
import { TAU, color, randomSeed } from '../paint.js'
import { lamina } from './botany.js'
import { Forms, radial } from '../forms.js'
const skin = 0xe3c996
function head(f, x, y, z, r, h, hair, len, side = 0) {
  // Keep the tableau's seeded stream independent of the portrait detail.
  for (let j = 0; j < 31; j++) f.world.r()
  const pose =
    side > 0 ? [-0.228, 1.393, 0.083] : side < 0 ? [0.202, -0.493, 0.047] : [0.014, 0.355, 0.023]
  portrait(f, f.p(x, y, z + r * 0.13), side > 0 ? 1 : side < 0 ? 2 : 0, pose, {
    size: h,
    skin: side < 0 ? 0xeee1c6 : side > 0 ? 0xe6d5ac : 0xd6a87e,
    wig: hair,
    length: len / h - 0.16,
    hero: true,
    eden: true,
    sitter: true,
  })
}
const faceFrame = new T.Matrix4(),
  faceAxes = new T.Matrix3(),
  faceOffset = new T.Vector3()
function shiftFeature(joint, x, y, z) {
  faceOffset.set(x, y, z).applyMatrix3(faceAxes)
  joint.elements[12] += faceOffset.x
  joint.elements[13] += faceOffset.y
  joint.elements[14] += faceOffset.z
}
function respond(b, { slot, frame, h }, amount, horizontal, vertical, brow) {
  if (!amount) return
  faceAxes.setFromMatrix4(faceFrame.multiplyMatrices(b[slot], frame))
  // The eye joint's vertical scale follows the lids, so the glance fades through a blink.
  const eyes = amount * h * b[slot + 1].determinant()
  shiftFeature(b[slot + 2], 0.052 * horizontal * eyes, 0.029 * vertical * eyes, 0.025 * horizontal * eyes)
  shiftFeature(
    b[slot + 3],
    0.052 * horizontal * eyes,
    0.029 * vertical * eyes,
    -0.025 * horizontal * eyes
  )
  shiftFeature(b[slot + 6], 0, 0.054 * brow * h * amount, -0.005 * brow * h * amount)
}
// One portrait at a time can notice a visitor in the quiet part of
// the cycle. Work in the moving face frame, including its painted tilt.
const visitor = new T.Vector3(),
  glance = new T.Matrix4()
function notice(actor, t, eye) {
  const phase = t % 13
  if (!eye || phase <= 9.38 || phase >= 12.48) return
  const { b, faces, o } = actor
  const face = faces[Math.floor(t / 13) % faces.length]
  const { slot, frame } = face
  faceFrame.multiplyMatrices(b[slot], frame)
  visitor.copy(eye).applyMatrix4(glance.multiplyMatrices(o.matrixWorld, faceFrame).invert())
  const distance = visitor.length()
  const weight =
    (1 - T.MathUtils.smoothstep(distance * o.scale.x, 2, 4.4)) *
    T.MathUtils.smoothstep(visitor.z / Math.max(distance, 1), 0.28, 0.73)
  if (!weight) return
  visitor.normalize()
  const eyes = weight * pulse(phase, 9.38, 9.74, 10.64, 11.67)
  respond(b, face, eyes, 0.72 * visitor.x, 0.6 * visitor.y, 0.14)
  const nod = weight * pulse(phase, 9.65, 10.42, 10.77, 12.48)
  if (!nod) return
  glance.makeRotationFromEuler(glanceAngles.set(-0.052 * nod * visitor.y, 0.08 * nod * visitor.x, 0))
  glance.premultiply(faceFrame).multiply(faceFrame.invert())
  for (let j = slot; j < slot + 10; j++) b[j].premultiply(glance)
}
const glanceAngles = new T.Euler()
function vestment(f, scale) {
  const silk = 0xe09b80,
    rose = 0xbe5f4f,
    flax = 0xf6c59b,
    gilt = 0xe4ae53
  const path = new T.CatmullRomCurve3(
    [
      [230, 669, 6],
      [230, 679, 13],
      [233, 688, 19.4],
      [235, 702, 19],
      [236, 719, 16.8],
      [236, 732, 18],
      [236, 759, 19.87],
      [235, 792, 21.53],
      [232, 823, 25.9],
      [232, 831, 25],
    ].map((v) => new T.Vector3(...v))
  )
  const pleat = (a, t) => {
    const spread = Math.sin(a * 3 - t * 3.3) * 0.38
    const ridge = a * 12 + Math.sin(t * 3 + a) * 1.72 + spread
    return (
      (Math.cos(ridge) + 0.34 * Math.sin(2 * ridge + 0.73) + 0.43 * Math.sin(19 * a + 5 * t + spread)) *
      (0.54 + 1.33 * t)
    )
  }
  const fold = (t, a) => {
    const { x, y, z: r } = path.getPointAt(t),
      k = pleat(a, t)
    const pull = 6.3 * Math.sin(2 * a + 0.3) + 2.4 * Math.cos(5 * a)
    return f.p(
      x + Math.sin(a) * (r * 1.276 + k),
      y + pull * t ** 3 + 1.26 * k * t * t,
      (r + 1.38 * k) * Math.cos(a) + 0.87
    )
  }
  const hem = drape(f, fold, scale)
  const gown = rings(
    f,
    93,
    132,
    (j, a) => hem(j / 92, a),
    (x, y, z, i) => {
      const a = ((i % 132) / 132) * TAU,
        t = Math.floor(i / 132) / 92
      return color(silk)
        .lerp(color(rose), 0.29 + 0.21 * Math.sin(a + 1.16))
        .multiplyScalar(1 + 0.077 * pleat(a, t) + 0.018 * Math.sin(y * 3.61))
    }
  )
  f.surface(gown, 0.62)
  // The edge follows the actual pleat profile, including the return at the back.
  for (const t of [0.978, 0.992]) {
    const seam = Array.from({ length: 165 }, (_, i) => hem(t, (i / 164) * TAU))
    f.curl(seam, [0.38, 0.37], t > 0.98 ? flax : gilt, 282, 7)
  }
  // Crossed mantle gathered at the hip. Each row is a strip of draped
  // fabric between two seams, with the lower edge hanging in a catenary.
  function sash(curves, dye) {
    const [top, bottom] = curves.map((c) => new T.CatmullRomCurve3(c.map((v) => new T.Vector3(...v))))
    const point = (t, u) => {
      const p = top.getPoint(t).lerp(bottom.getPoint(t), u)
      const fall = Math.sin(t * Math.PI)
      p.y += fall * (3.8 * u + 1.72 * Math.sin(4 * u + t * 3))
      p.z +=
        fall *
        (1.04 * Math.cos(11 * u + 3 * t) + 1.92 * Math.sin(u * 6 + t) + 0.43 * Math.sin(u * 27 - t * 8))
      return f.p(p.x, p.y, p.z)
    }
    const g = new T.PlaneGeometry(1, 1, 62, 31)
    const p = g.attributes.position
    for (let j = 0; j <= 31; j++)
      for (let i = 0; i <= 62; i++) p.setXYZ(j * 63 + i, ...point(i / 62, j / 31))
    g.computeVertexNormals()
    f.surface(
      f.ink(g, (x, y, z, i) =>
        color(dye).multiplyScalar(
          0.936 + 0.093 * Math.cos((11 * Math.floor(i / 63)) / 31 + (3 * (i % 63)) / 62)
        )
      ),
      0.55
    )
    for (const u of [0, 0.93, 1]) {
      const edge = Array.from({ length: 51 }, (_, i) => point(i / 50, u))
      f.curl(
        edge,
        [0.31, u === 0.93 ? 0.262 : 0.66, 0.31],
        u === 0.93 ? gilt : u === 1 ? rose : flax,
        84,
        8
      )
    }
  }
  sash(
    [
      [
        [209, 731, 5],
        [217, 729, 18],
        [236, 722, 23],
        [248, 715, 19],
        [252, 712, 8],
      ],
      [
        [211, 749, 7],
        [219, 752, 22],
        [235, 746, 27],
        [249, 729, 19],
        [253, 718, 9],
      ],
    ],
    0xe8af93
  )
}
// A line of toes emerges on the right in tile 210. Behind it the two
// feet take the weight on separate patches, clear of Adam's insteps.
function stance(f, s) {
  // The shared foot builder uses metres. Convert to the same atlas
  // units as the robe before sampling the two planted soles.
  const footScale = s / 0.00945
  const x = X(f.u),
    z = Z(f.v),
    level = base(f.u, f.v)
  for (const side of [-1, 1]) {
    const start = f.shapes.length
    const forward = side > 0
    foot(f, [0, 0.079, 0], false, side, 0xc68e5c, false)
    // The inside of the ankle continues into the shadow of the robe.
    f.oval([0, 0.117, -0.004], [0.037, 0.094, 0.041], 0xa5704d, [], 18)
    for (const g of f.shapes.slice(start)) {
      g.rotateY(forward ? 1.015 : 1.09)
      g.translate(forward ? 0.082 : -0.006, 0, forward ? 0.036 : -0.143)
      g.scale(footScale, footScale, footScale)
      const { position: p, color: c } = g.attributes
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i),
          v = p.getZ(i)
        const bed = f.world.ground ? terrainY(f.world.ground, x + u, z + v) - level : 0
        const highlight = 0.56 + 0.43 * T.MathUtils.smoothstep(u / footScale, 0.12, 0.27)
        p.setXYZ(i, u / s, (bed + p.getY(i) - 0.0006) / s, v / s)
        c.setXYZ(i, c.getX(i) * highlight, c.getY(i) * highlight, c.getZ(i) * highlight)
      }
      g.computeVertexNormals()
    }
  }
}
export function creation(w) {
  const f = new Study(w, meetingU, 830, 'Сотворение Евы', 232, 835)
  const s = meetingScale
  vestment(f, s)
  head(f, 229, 660, 4, 11.4, 14.7, 0x775226, 32)
  const blessCreator = creator(f, 0, f.faces[0])
  const adamStart = f.shapes.length
  sitter(f, false, skin)
  head(f, 133, 723, 2, 10.34, 12.1, 0x674215, 18, 1)
  const raiseAdam = adam(f, adamStart, f.faces[1])
  seat(f, adamStart, s, false)
  const eveStart = f.shapes.length
  sitter(f, true, 0xf0d7b5)
  head(f, 315, 689, 3, 10.81, 13.38, 0x866623, 74, -1)
  const bowEve = eve(f, eveStart, f.faces[2])
  seat(f, eveStart, s, true)
  stance(f, s)
  assign(f, 0, 0)
  const o = f.place(s, 0, 0.0)
  o.material = w.creationPaint
  const wrist = f.p(222, 704, 30)
  attach(
    w,
    o,
    (actor, t, eye) => {
      tableau(actor, t)
      const { b, faces } = actor
      const phase = t % 13
      const bless = pulse(phase, 0.45, 2.21, 3.86, 6.07)
      pivot(b[31], b[0], wrist, 0.13 * bless, -0.075 * bless, 0.157 * bless)
      blessCreator(actor, t)
      raiseAdam(actor, t)
      bowEve(actor, t)
      // Adam looks over after Eve's breath. She meets his eyes as her lids open,
      // then the Creator follows her reply with a smaller look back towards her.
      const adamLook = phase - faces[2].breathAt - 0.18,
        eveLook = adamLook - 0.73,
        creatorLook = eveLook - 0.28
      respond(b, faces[1], pulse(adamLook, 0, 0.46, 1.43, 2.16), 0.27, -0.17, 0.24)
      respond(b, faces[2], pulse(eveLook, 0, 0.48, 1.03, 1.64), -0.33, 0.31, 0.17)
      respond(b, faces[0], pulse(creatorLook, 0, 0.39, 0.79, 1.64), 0.55, 0.13, -0.15)
      notice(actor, t, eye)
    },
    { faces: f.faces, jointCount: creationSlots }
  )
  // Leave a walkable perimeter around the actual bodies, including
  // the offered wrist, the blessing hand and the ends of the feet.
  for (const [x, z, radius] of [
    [130, 4, 21],
    [160, 3, 18],
    [188, 5, 14],
    [232, 1, 30],
    [220, 26, 12],
    [270, 20, 13],
    [307, 2, 21],
    [337, -3, 14],
  ])
    w.block(o.position.x + (x - 232) * s, o.position.z + z * s, radius * s)
  tree(w)
  if (w.ground) woodland(w)
}

// The tree line in tiles 145–147 descends towards the grassy field on
// Eve's side. Set the trunks behind the dais, clear of the path between
// the group and the pool. No draws from the placement stream.
function woodland(w) {
  const hedge = new Forms(),
    leaves = new Leaves()
  const random = randomSeed(1480)
  for (const [dx, dz, size] of [
    [-6.3, -6.1, 1.39],
    [-4.7, -4.91, 1.27],
    [-3.57, -6.56, 1.55],
    [-2.66, -4.95, 1.38],
    [-1.33, -6.26, 1.48],
    [-0.51, -4.38, 1.46],
    [0.62, -5.83, 1.32],
    [1.43, -4.43, 1.11],
    [2.75, -5.8, 0.96],
  ]) {
    const x = X(meetingU) + dx,
      z = Z(830) + dz
    treeCrown(
      hedge,
      leaves,
      x,
      terrainY(w.ground, x, z),
      z,
      size,
      Array.from({ length: 8 }, () => random(1.94, 2.82)),
      w.ground
    )
    w.block(x, z, 0.174 * size)
    ;(w.trees ??= []).push({ x, z, r: 0.19 * size })
  }
  leaves.mesh(hedge)
  const trees = hedge.mesh(w.paint)
  trees.name = 'Роща за первой парой'
  w.scene.add(trees)
}
function tree(w) {
  const m = new Model(w, 78, 814, 'Драконово дерево'),
    r = randomSeed(529),
    bark = (x, y, z) =>
      color(0x846746).lerp(
        color(0xc1ad78),
        0.35 +
          0.146 * Math.cos(y * 7.65 + Math.sin(x * 9 + z * 7)) +
          0.129 * Math.sin(39 * x + 17 * z + y * 1.17) +
          r(-0.065, 0.065)
      )
  const axis = (t) => [0.235 * Math.sin(t * 0.692), t, 0.148 * Math.sin(t * 1.328)]
  rings(
    m,
    95,
    42,
    (j, a) => {
      const t = j * 0.114 - 0.4,
        [x, y, z] = axis(t)
      const f =
        0.57 -
        0.014 * t +
        0.29 * Math.exp(-t * 1.75) +
        0.071 * Math.cos(a * 6 + t) +
        0.038 * Math.sin(a * 11 - t * 1.7)
      const d = f * (0.995 + 0.033 * Math.sin(t * 8 + 1.2 * Math.sin(a * 4 + t * 0.78)))
      return [x + Math.cos(a) * d, y, z + Math.sin(a) * d]
    },
    bark
  )
  // A small reddish accent in a wound in the grey bark. Reading it as
  // resin is a reconstruction. Keep the vine and its berries separate.
  const scar = (y, a, offset) => {
    const [x, , z] = axis(y)
    const barkRadius =
      0.57 -
      0.014 * y +
      0.29 * Math.exp(-y * 1.75) +
      0.071 * Math.cos(6 * a + y) +
      0.038 * Math.sin(11 * a - y * 1.7)
    const d = barkRadius * (0.995 + 0.033 * Math.sin(y * 8 + 1.2 * Math.sin(a * 4 + y * 0.78))) + offset
    return [x + Math.cos(a) * d, y, z + Math.sin(a) * d]
  }
  const seam = (t) => scar(2.42 - 0.56 * t, 1.22 + 0.042 * Math.sin(t * 6) + 0.12 * t, 0.014)
  const crack = Array.from({ length: 23 }, (_, i) => seam(i / 22))
  m.curl(crack, [0.006, 0.045, 0.024, 0.032, 0.002], 0x613624, 28, 7)
  m.curl(
    crack.slice(3, 18).map(([x, y, z]) => [x + 0.008, y, z + 0.026]),
    [0.011, 0.028, 0.018, 0.012, 0.002],
    0x9f3921,
    21,
    8
  )
  for (const t of [0.32, 0.57, 0.82]) {
    const [x, y, z] = seam(t)
    m.oval([x + 0.009, y, z + 0.026], [0.026, 0.053, 0.024], 0x8c2714, [], 13)
    m.oval([x + 0.004, y + 0.023, z + 0.047], [0.006, 0.01, 0.004], 0xf9b353, [], 9)
  }
  radial(11, (u, v, a, i) => {
    const d = r(0.86, 1.39)
    m.curl(
      [axis(2), [0.17 + u * 0.369, 0.89, v * 0.371], [u * 0.68, 0.19, v * 0.693], [d * u, -0.18, d * v]],
      [0.161, 0.248, 0.174, 0.015],
      bark,
      22,
      9
    )
    const h = r(1.8, 5.7)
    m.oval(
      [u * 0.518, h, v * 0.518],
      [0.112, 0.189, 0.109],
      i % 2 ? 0x4a432a : 0x655431,
      [0.21, a, 0.16],
      11
    )
  })
  radial(12, (dx, dz, a, i) => {
    const h = w.r(7.06, 13.56),
      d = w.r(1.26, 4.15),
      x = dx * d,
      z = dz * d
    const joint = Math.min(h - 3.21, 4 + i * 0.23)
    m.curl(
      [
        axis(joint),
        [x * 0.46, joint + (h - joint) * 0.4, z * 0.46],
        [x * 0.89, h - 1.72, z * 0.89],
        [x * 0.981, h - 0.67, z * 0.981],
        [x, h, z],
      ],
      [0.413, 0.397, 0.327, 0.29, 0.267],
      bark,
      29,
      20
    )
    radial(13, (u, v, b, j) => {
      const l = w.r(0.6, 2.16),
        lift = w.r(0.6, 1.78),
        oil = w.r() > 0.5 ? 0x94a039 : 0x728125
      lamina(m, x, h, z, b, l, lift, 0.196, 0.136, r(-0.42, 0.42), oil, false, 0.074)
      lamina(
        m,
        x,
        h - 0.111,
        z,
        b + 0.186,
        l * 1.07,
        lift * 0.31,
        0.172,
        0.348,
        r(-0.53, 0.53),
        j % 2 ? 0x536321 : 0x737c2a,
        false,
        0.093
      )
      lamina(
        m,
        x,
        h,
        z,
        b - 0.28,
        l * 0.43,
        lift * 1.33,
        0.117,
        0.42,
        r(-0.3, 0.3),
        j % 2 ? 0x9aa432 : 0x687d2a,
        false,
        0.078
      )
    })
    for (let k = 0; k < 7; k++) {
      const t = k / 6
      m.ring(
        [x - 0.058 * x * t, h - 0.055 - 0.86 * t, z - 0.058 * z * t],
        0.248 + t * 0.021,
        0.035,
        k % 2 ? 0x9d854f : 0x826842,
        [Math.PI / 2 - 0.117 * dz, 0.01, 0.106 * dx],
        23
      )
    }
    m.curl(
      [
        [x, h, z],
        [x + 0.36, h + 1.26, z],
        [x + 0.5, h + 2.32, z + 0.45],
      ],
      [0.061, 0.04, 0.014],
      gold
    )
    for (let k = 0; k < 9; k++)
      m.oval(
        [x + 0.4 + w.r(-0.21, 0.21), h + 1.39 + k * 0.09, z + 0.4],
        [0.041, 0.071, 0.044],
        cream,
        [],
        6
      )
  })
  for (let j = 0; j < 3; j++) {
    const nodes = Array.from({ length: 38 }, (_, k) => [
      axis(k * 0.213)[0] + 0.636 * Math.cos(k * 0.38 + j * 2),
      k * 0.213,
      axis(k * 0.213)[2] + 0.636 * Math.sin(k * 0.38 + j * 2),
    ])
    m.curl(
      nodes,
      nodes.map(() => 0.031),
      0x475324,
      65,
      5
    )
    nodes.forEach(([x, y, z], i) => {
      m.rod([x, y, z], [x * 1.42, y, z * 1.42], 0.021, 0.012, 0x485726, 6)
      lamina(
        m,
        x * 1.28,
        y,
        z * 1.28,
        Math.atan2(z, x) + 0.52,
        0.398,
        0.026,
        0.158,
        0.141,
        0.443,
        i % 3 ? 0x86972e : 0x698333,
        false,
        0.046
      )
      if (i % 7 === 1) m.rod([x, y, z], [x * 1.48, y - 0.145, z * 1.48], 0.032, 0.016, 0x506326, 6)
      m.oval(
        [x * 1.4, y, z * 1.4],
        [0.171, 0.205, 0.066],
        i % 3 ? 0x83912c : 0x586426,
        [0.46, i * 0.38, 0.5],
        8
      )
      if (i % 7 === 1)
        for (let k = 0; k < 21; k++)
          m.oval(
            [x * 1.48 + 0.124 * Math.cos(k * 2.4), y - k * 0.018, z * 1.48 + 0.126 * Math.sin(k * 2.4)],
            [0.074, 0.091, 0.082],
            0x492326,
            [],
            7
          )
    })
  }
  vineBirds(w, m.place(0.94, 0, 0.68), axis)
}
