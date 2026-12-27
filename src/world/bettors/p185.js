import { BufferAttribute, BufferGeometry, MathUtils } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

const bell = (x) => Math.exp(-x * x)
const smooth = MathUtils.smoothstep

function sculptBack(a) {
  const source = a.o.geometry
  const { joints: j, normal: oldNormal } = source.attributes
  const { slot } = a.body.face
  const hair = (i) => j.getX(i) === slot && j.getY(i) === 2
  const index = source.index.array
  const skin = []
  for (let k = 0; k < index.length; k += 3) {
    const i = index[k],
      u = index[k + 1],
      v = index[k + 2]
    if (!hair(i) || !hair(u) || !hair(v)) skin.push(i, u, v)
  }
  const g = new BufferGeometry().setIndex(skin)
  g.sitter = source.sitter
  for (const [name, attr] of Object.entries(source.attributes)) {
    if (name === 'normal') continue
    g.setAttribute(name, name === 'position' || name === 'color' ? attr.clone() : attr)
  }

  const { position: p, color: pigment } = g.attributes
  const { pelvis, hips, theta, yaw, dip } = a.body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const normalBlend = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) < 1 || j.getX(i) > 2 || j.getY(i) > 3) continue
    const y = p.getY(i) - pelvis,
      z = p.getZ(i)
    const section = MathUtils.clamp((y * c + z * s) / 0.528, 0, 1)
    const twist = yaw * section
    const x =
      (p.getX(i) - hips * (1 - 1.44 * section) - 0.007 * Math.sin(section * 6.1)) / Math.cos(twist)
    const h = y * c + z * s - x * dip * section
    const rear = s * y - c * z - x * Math.sin(twist) - 0.022 * Math.sin(5.31 * section)
    const side = Math.abs(x)
    const mask = smooth(rear, 0.021, 0.072) * smooth(h, 0.14, 0.245) * (1 - smooth(h, 0.663, 0.717))
    if (!mask) continue

    // The blade-side shoulder rises into the trapezius. The lower angle
    // emerges below the rounded plane and the medial edge fades into the ribs.
    const near = x < 0 ? 1 : 0
    const angle = h - 0.374 - 0.023 * near
    const edge = side - 0.065 - (0.26 + 0.16 * near) * angle
    const plane = bell((edge - 0.032) / 0.047) * bell((angle - 0.036) / 0.092)
    const rim = bell((edge - 0.005) / 0.019) * bell((angle - 0.009) / 0.074)
    const hollow = bell((edge + 0.018) / 0.022) * bell((angle + 0.004) / 0.075)
    const crest = bell((h - 0.454 - 0.21 * side - 0.011 * near) / 0.031) * bell((side - 0.121) / 0.062)
    const strip = bell((side - 0.023 - 0.36 * (0.641 - h)) / 0.019) * bell((h - 0.562) / 0.082)
    const furrow = bell(x / 0.016) * bell((h - 0.375) / 0.143)
    const vertebra = bell(x / 0.021) * bell((h - 0.578) / 0.035)
    const pinch = bell((h - 0.622 + 0.27 * x - 2.1 * x * x) / 0.011) * bell(x / 0.053)
    const lift =
      mask *
      ((0.01 + near * 0.006) * plane +
        0.006 * rim -
        0.005 * hollow +
        0.006 * crest +
        0.007 * strip -
        0.0025 * furrow +
        0.0035 * vertebra -
        0.0017 * pinch)
    p.setY(i, p.getY(i) + lift * s)
    p.setZ(i, z - lift * c)
    normalBlend[i] = smooth(mask, 0, 0.52)

    // Ochre on the broad shoulder, broken highlights drawn along the
    // blade and a narrow glaze where the skin bunches below the hairline.
    const brush = 0.021 * Math.sin(69 * (angle - 0.46 * side) + 1.9 * Math.sin(26 * side))
    const light = mask * (0.076 * plane + 0.053 * rim + 0.043 * crest + 0.041 * strip + brush * plane)
    const shade = mask * (0.085 * hollow + 0.071 * furrow + 0.091 * pinch)
    pigment.setXYZ(
      i,
      pigment.getX(i) * (1 + light - 0.86 * shade),
      pigment.getY(i) * (1 + 0.72 * light - shade),
      pigment.getZ(i) * (1 + 0.35 * light - 0.97 * shade)
    )
  }
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    const k = normalBlend[i]
    const x = MathUtils.lerp(oldNormal.getX(i), n.getX(i), k)
    const y = MathUtils.lerp(oldNormal.getY(i), n.getY(i), k)
    const z = MathUtils.lerp(oldNormal.getZ(i), n.getZ(i), k)
    const len = Math.hypot(x, y, z) || 1
    n.setXYZ(i, x / len, y / len, z / len)
  }
  a.o.geometry = g
}

// Close dark waves follow the crown towards an uneven hairline. Each
// drawn lock starts and ends in the cap and tapers over the cut ends.
function crop(w, a) {
  const m = new Model(w, a.u, a.v, 'Короткие пряди на затылке')
  const rows = w.cpu ? 25 : 38,
    sides = w.cpu ? 62 : 106
  const ink = color(0x3e2e20)
  const scalp = (f, angle, proud = 0) => {
    const front = Math.max(0, Math.cos(angle)),
      back = Math.max(0, -Math.cos(angle))
    const temple = bell((Math.abs(angle) - 1.13) / 0.21)
    const sideburn = bell((Math.abs(angle) - 1.52) / 0.095)
    const edge =
      0.114 +
      0.467 * front -
      0.727 * back +
      0.136 * temple -
      0.14 * sideburn +
      0.024 * Math.sin(13 * angle) +
      0.015 * Math.sin(27 * angle + 0.84)
    const t = Math.acos(edge) * f
    const v = angle + (1 - f) * (0.36 + 0.19 * Math.sin(angle * 2.1 + 3.8 * f))
    const wave =
      Math.sin(t) *
      (0.013 * Math.sin(25 * angle + 2 * Math.sin(8 * f + 2 * angle)) +
        0.013 * Math.sin(11 * angle + 4 * f))
    return [
      (0.749 + proud + wave) * Math.sin(t) * Math.sin(v),
      0.096 + (0.981 + 0.22 * proud) * Math.cos(t),
      -0.061 + (0.855 + proud + wave) * Math.sin(t) * Math.cos(v),
    ]
  }
  rings(
    m,
    rows,
    sides,
    (j, t) => {
      const a = t > Math.PI ? t - 2 * Math.PI : t
      const f = 1 - Math.max(0, j - 1) / (rows - 1)
      return scalp(f, a, j === 0 ? -0.07 : 0)
    },
    (x, y, z, i) => {
      const a = ((i % sides) * 2 * Math.PI) / sides
      const stroke = Math.sin(25 * a + 2 * Math.sin(7.4 * y + 2 * a))
      return ink
        .clone()
        .multiplyScalar(0.88 + 0.15 * y + 0.13 * stroke + 0.077 * Math.sin(11 * a + 3 * y))
    }
  )
  const locks = w.cpu ? 44 : 78
  for (let j = 0; j < locks; j++) {
    const angle = -Math.PI + (2 * Math.PI * (j + 0.42 + 0.23 * Math.sin(5 * j))) / locks
    const root = 0.19 + 0.26 * (0.5 + 0.5 * Math.cos(j * 4.41))
    const end = 0.94 + 0.071 * Math.sin(j * 2.74 + 0.77)
    const path = Array.from({ length: 11 }, (_, k) => {
      const t = k / 10
      const d = (0.033 + 0.021 * Math.cos(j * 1.34)) * Math.sin(5.64 * t + j * 0.51)
      return scalp(MathUtils.lerp(root, end, t), angle + d, 0.017 * Math.sin(Math.PI * t) - 0.004)
    })
    const stroke = ink.clone().multiplyScalar(1.19 + 0.33 * Math.sin(j * 2.17))
    m.curl(path, [0.001, 0.009, 0.014, 0.011, 0.001], () => stroke, 15, 4)
  }
  for (const g of m.shapes) {
    bind(g, a.body.face.slot, 2, (_, y) => 0.17 * smooth(-y, 0.54, 0.72))
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const hair = mount(m, a.o, [0, 0, 0])
  if (w.flesh) hair.material = w.flesh
  hair.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  sculptBack(a)
  crop(w, a)
  a.restTilt = -0.09
  a.restPitch = 0.235
  a.restYaw = -0.074
  a.pitch = 0.275
  a.yaw = 0.255
  const study = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = study(t)
    const since = t - at
    const d = since - period * Math.round(since / period)
    // The caught breath pulls the chin down before his shoulders release.
    const intake = pulse(d, -0.51, -0.19, -0.095, 0.09)
    const duck = pulse(d, -0.12, 0.14, 0.38, 1.11)
    const release = pulse(d, 0.18, 0.44, 0.74, 1.52)
    cue.breath += 0.36 * intake - 0.365 * release
    cue.yaw += 0.132 * duck - 0.037 * release
    cue.pitch += 0.094 * duck - 0.034 * release
    cue.tilt -= 0.065 * duck
    cue.incline += 0.042 * duck
    cue.leftCurl += 0.138 * duck
    return cue
  }
}

export default {
  name: 'Отвернувшийся игрок',
  build: [0.79, 0.65, 0.26, 0.4],
  relief: [0.31, 0.58, -0.29, 0.17],
  face: [0.67, 0.63, -0.52, -0.28, 0.21, 0.71, -0.32, -0.25],
  tones: [0.09, 0.34, 0.74, -0.3, -0.16],
  cue: 17.82,
  clutch: 0.23,
  look: 0.44,
  pitch: 0.49,
  brace: 0.27,
  // When the die settles in the thrower's hand, he peers down and draws one elbow in.
  answer: [0, 0.47, 1.76, 0.48],
  restArms: [
    [0.33, -0.24, -0.18],
    [0.29, -0.48, 0.21],
  ],
  gesture: [1, 0.039, 0.092, 0.117, -0.041],
  expression: [0.43, -0.16, 0.09, 0.19],
  voice: 'sigh',
  rate: 0.79,
  breath: 5.76,
  gain: 0.057,
}
