import { principal } from './cast.js'
import { woodland } from './woodland.js'
import { foot } from './extremities.js'
import { terrainY } from './grove.js'
import { meetingScale, meetingU, X, Z, base } from './map.js'
import { dragonTree } from './dragonTree.js'
import { seat, drape } from './seat.js'
import { adam } from './adam.js'
import { eve } from './eve.js'
import { creator } from './creator.js'
import { rings } from './sculpt.js'
import * as T from 'three'
import { sitter } from './sitters.js'
import { tableau } from './acting.js'
import { attach, assign, creationSlots, pivot, pulse } from './rig.js'
import { portrait, settleRims } from './portrait.js'
import { Study } from './art.js'
import { TAU, color } from '../paint.js'
const skin = 0xe3c996
function head(f, x, y, z, r, h, hair, len, side = 0) {
  // Keep the tableau's seeded stream independent of the portrait detail.
  for (let j = 0; j < 31; j++) f.world.r()
  const bow = f.classic ? [0.202, -0.493, 0.047] : [0.191, -0.406, 0.125]
  const pose =
    side > 0 ? [-0.228, 1.393, 0.083] : side < 0 ? bow : [0.014, f.classic ? 0.355 : 0.45, 0.023]
  portrait(f, f.p(x, y, z + r * 0.13), side > 0 ? 1 : side < 0 ? 2 : 0, pose, {
    form: principal(side < 0),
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
    // Finish the instep before projecting the sole. The arch changes
    // when the guide rings are replaced with the final skin.
    const parts = f.shapes.slice(start)
    let sole = Infinity
    for (const g of parts) {
      g.finishSkin?.()
      const { position } = g.attributes
      for (let i = 0; i < position.count; i++) sole = Math.min(sole, position.getY(i))
    }
    for (const g of parts) {
      g.translate(0, -sole, 0)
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
export function meeting(w, classic = false) {
  const f = new Study(w, meetingU, 830, 'Сотворение Евы', 232, 835)
  f.classic = classic
  const s = meetingScale
  if (!classic) f.form = principal()
  vestment(f, s)
  head(f, classic ? 229 : 229.43, classic ? 660 : 658.81, 4, 11.4, 14.7, 0x775226, 32)
  const blessCreator = creator(f, 0, f.faces[0])
  const adamStart = f.shapes.length
  sitter(f, false, skin)
  head(f, 133, 723, 2, 10.34, 12.1, 0x674215, 18, 1)
  const raiseAdam = adam(f, adamStart, f.faces[1])
  seat(f, adamStart, s, false)
  const eveStart = f.shapes.length
  if (!classic) f.form = principal(true)
  sitter(f, true, 0xf0d7b5)
  head(f, 315, 689, 3, 10.81, 13.38, 0x866623, 74, -1)
  const bowEve = eve(f, eveStart, f.faces[2])
  seat(f, eveStart, s, true)
  if (!classic) for (const face of f.faces) settleRims(f.shapes, face)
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
}

export function creation(w) {
  meeting(w, new URLSearchParams(globalThis.location?.search).get('figures') === 'main')
  dragonTree(w)
  if (w.ground) woodland(w)
}
