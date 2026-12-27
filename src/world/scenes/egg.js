import { PlaneGeometry, Vector3, CatmullRomCurve3 } from 'three'
import { Model, ink, cream } from '../art.js'
import { actorAt, breathCue, study } from '../acting.js'
import { pulse } from '../rig.js'
import { clamp, color } from '../../paint.js'

// Tile 151 shows the ochre forewing overlapping a paler hindwing.
const tilt = 0.47
const wingRate = 0.83
const stroke = (2 * Math.PI) / wingRate
const peak = stroke / 4
const period = 3 * stroke
const studyScale = 0.259
const rootU = 779 + 345 * studyScale
const rootV = 570 + 168 * studyScale
const forewing = [
  [644, 303],
  [546, 318],
  [451, 327],
  [411, 294],
  [375, 243],
  [348, 182],
  [316, 138],
  [335, 109],
  [345, 77],
  [391, 91],
  [457, 115],
  [524, 143],
  [574, 181],
  [621, 229],
  [656, 290],
]
const hindwing = [
  [646, 294],
  [552, 277],
  [475, 245],
  [419, 192],
  [386, 111],
  [375, 65],
  [391, 50],
  [395, 24],
  [390, 3],
  [425, 7],
  [469, 28],
  [516, 53],
  [564, 99],
  [606, 154],
  [646, 219],
  [661, 282],
]
const fromTile = ([x, y]) =>
  new Vector3((787.5 + x / 8 - rootU) / studyScale, (rootV - 576 - y / 8) / studyScale, 0)
const hinge = fromTile([628, 310])
const overlapEdge = forewing.slice(8).map(fromTile)

function wing(m, side) {
  const around = m.world.cpu ? 23 : 36
  const across = m.world.cpu ? 9 : 13
  for (const outline of [hindwing, forewing]) {
    const fore = outline === forewing
    const edge = new CatmullRomCurve3(outline.map(fromTile))
    const g = new PlaneGeometry(1, 1, around, across)
    const { position } = g.attributes
    for (let i = 0; i <= around; i++) {
      const u = 1 - i / around
      const tip = edge.getPoint(u)
      for (let j = 0; j <= across; j++) {
        const v = 0.009 + (0.991 * j) / across
        const depth = 3 + 7 * Math.sin(Math.PI * v) + v * (fore ? 6 : 1.5)
        const ribs = 0.65 * Math.sin(10 * Math.PI * u) * Math.sin(Math.PI * v)
        position.setXYZ(
          j * (around + 1) + i,
          hinge.x + (tip.x - hinge.x) * v,
          hinge.y + (tip.y - hinge.y) * v,
          side * (depth + ribs)
        )
      }
    }
    g.computeVertexNormals()
    m.ink(g, (x, y, _z, i) => {
      const u = 1 - (i % (around + 1)) / around
      const v = Math.floor(i / (around + 1)) / across
      const paleBand = y > 45 + 0.33 * x && y < 62 + 0.33 * x
      const rim = v > 0.81 && u > 0.22 && u < 0.9
      const pigment = rim ? 0x353025 : paleBand ? 0xd8c78b : fore ? 0xb78b5b : 0xa89b76
      return color(pigment).multiplyScalar(0.78 + 0.19 * v + 0.055 * Math.sin(10 * Math.PI * u) * v)
    })
    // Both lobes carry the painted marks through the folding motion.
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    m.wash(
      g,
      [
        rootU + min.x * studyScale,
        rootV - max.y * studyScale,
        (max.x - min.x) * studyScale,
        (max.y - min.y) * studyScale,
      ],
      0.9
    )
    if (!fore) {
      // Continue the pale pigment under the forewing where the atlas cannot see it.
      const { art } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i)
        const next = overlapEdge.findIndex((p) => p.x > x)
        if (next < 1) continue
        const a = overlapEdge[next - 1],
          b = overlapEdge[next]
        const edgeY = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
        art.setZ(i, art.getZ(i) * clamp((position.getY(i) - edgeY + 2) / 8))
      }
    }
    g.rotateZ(-tilt)
  }
  return m.place()
}

export default function (w) {
  const m = new Model(w, 898, 689, 'Бабочка на синем соцветии')
  m.curl(
    [
      [-80, -5, 0],
      [-63, -3, 0],
      [-35, -2, 0],
      [-11, 0, 0],
    ],
    [1.3, 6, 5, 7],
    (x, y) => color(0x615341).multiplyScalar(0.85 + y * 0.036),
    20,
    10
  )
  m.oval([-11, 0, 0], [14, 10, 9], 0x372e23)
  m.oval([3, 0, 0], [8, 7, 7], ink)
  for (const d of [-1, 1]) {
    m.oval([6, 1, 5 * d], [4, 4, 3], 0x413b2b, [], 10)
    m.oval([7, 3, 7 * d], [1, 1, 1], cream, [], 6)
    const tip = [44, 21, d * 18]
    m.curl([[6, 4, 3 * d], [20, 15, 7 * d], [37, 21, 14 * d], tip], [1, 0.6, 0.55, 1], ink, 14, 5)
    m.oval(tip, [2.9, 1.2, 1.2], ink, [], 8)
    for (let i = 0; i < 3; i++) {
      const x = 3 - i * 10
      m.curl(
        [
          [x - 4, -4, d * 4],
          [x - 9, -13, d * (10 + i * 2)],
          [x, -23 - i * 5, d * 13],
          [x + 9, -29 - i * 6, d * 10],
        ],
        [1.7, 1.1, 0.72, 0.35],
        ink,
        9,
        5
      )
    }
  }
  m.curl(
    [
      [6, -3, 0],
      [13, -9, 1],
      [21, -14, 0],
      [26, -20, 0],
    ],
    [1.5, 0.8, 0.6, 0.3],
    ink,
    13,
    5
  )
  const body = m.place(0.0156)
  body.position.add(new Vector3(-2.69, 7.13, 0.58))
  body.rotation.z = tilt
  body.userData.foley = {
    profile: ['silk', 8.9, 0.064, stroke, 1.46],
    point: [-11, 0, 0],
    cue: [stroke, peak - 0.82],
  }
  const wings = [-1, 1].map((d) => {
    const leaf = wing(new Model(w, 898, 689, 'Крыло бабочки'), d)
    body.add(leaf)
    leaf.position.set(0, 0, 0)
    return leaf
  })
  // Faces crowd under the broken rim on tiles 167–168. Every third wing
  // spread passes through the group as an intake, a look and a delayed reply.
  const beat = (t) => (t % period) - peak
  for (const [u, v, at, rate] of [
    [884, 702, 0.31, 1.13],
    [909, 703, 1.73, 0.94],
    [897, 708, 2.24, 1.06],
    [881, 715, 2.38, 0.97],
    [899, 716, 3.13, 1.03],
  ])
    breathCue(w, u, v, period, peak + at, 'sigh', rate, 0.058)
  const seated = actorAt(w, 897, 708)
  const atRim = actorAt(w, 899, 716)
  // The butterfly is behind the kneeling sitter. As it spreads its wings,
  // the downward glance follows the raised knee in the foreground.
  const knee = new Vector3()
  const foreground = () => {
    if (!atRim) return
    const leg = atRim.body.legs.find((l) => l.d > 0)
    return knee.fromArray(leg.knee).applyMatrix4(atRim.b[leg.thigh]).applyMatrix4(atRim.o.matrixWorld)
  }

  study(
    w,
    884,
    702,
    (t) => {
      const k = beat(t)
      const intake = pulse(k, 0.08, 0.31, 0.57, 1.31)
      return {
        brow: 0.22 * intake,
        breath: 0.29 * intake,
        smile: 0.12 * pulse(k, 0.77, 1.09, 1.67, 2.48),
        fix: 0.36 * pulse(k, 0.12, 0.67, 1.38, 2.02),
      }
    },
    seated
  )
  study(
    w,
    909,
    703,
    (t) => {
      const k = beat(t)
      const hold = pulse(k, 0.36, 0.82, 1.52, 2.18)
      return {
        brow: -0.13 * hold,
        smile: -0.09 * hold,
        breath: 0.16 * pulse(k, 1.41, 1.73, 2.08, 2.65),
        fix: 0.55 * hold,
        squint: 0.19 * hold,
      }
    },
    foreground
  )
  study(
    w,
    897,
    708,
    (t) => {
      const k = beat(t)
      const aside = pulse(k, 0.59, 0.96, 1.52, 2.17)
      const answer = pulse(k, 1.81, 2.24, 2.64, 3.49)
      return {
        yaw: -0.08 * aside + 0.055 * answer,
        pitch: -0.042 * aside,
        brow: 0.12 * aside,
        smile: 0.16 * answer,
        breath: 0.12 * answer,
        fix: 0.44 * pulse(k, 0.59, 1.09, 1.72, 2.32),
      }
    },
    atRim
  )
  study(
    w,
    881,
    715,
    (t) => {
      const k = beat(t)
      const reply = pulse(k, 1.94, 2.38, 2.8, 3.68)
      return {
        yaw: 0.074 * reply,
        tilt: -0.027 * reply,
        smile: 0.13 * reply,
        breath: 0.14 * reply,
        fix: 0.4 * pulse(k, 1.78, 2.28, 2.86, 3.52),
      }
    },
    atRim
  )
  study(w, 899, 716, (t) => {
    const k = beat(t)
    const glance = pulse(k, 2.22, 2.55, 2.87, 3.34)
    const release = pulse(k, 2.74, 3.13, 3.48, 4.56)
    return {
      yaw: 0.061 * glance,
      brow: 0.115 * glance,
      smile: 0.18 * release,
      breath: -0.21 * release,
      part: 0.2 * pulse(k, 2.37, 2.88, 3.12, 3.75),
    }
  })

  // A brief spread followed by a smaller settling motion. The feet stay set.
  w.animate.push((t) => {
    // Five slow folds and 29 small tremors return with the third spread.
    const phase = ((t % period) * wingRate) / 3
    const open = (0.5 + 0.5 * Math.sin(phase * 3)) ** 9
    const spread = 0.13 + 0.025 * Math.sin(phase * 5) + open * (0.28 + 0.11 * Math.sin(phase * 29))
    wings[0].rotation.x = -spread
    wings[1].rotation.x = spread
  })
}
