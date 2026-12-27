import { BufferAttribute, Color, Ray, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

export default {
  name: 'Игрок с белой повязкой',
  build: [0.59, 0.31, -0.33, 0.48],
  relief: [0.69, -0.43, 0.25, 0.57],
  face: [0.37, -0.65, 0.76, -0.24, 0.49, 0.74, -0.38, 0.31],
  tones: [-0.43, 0.35, 0.51, 0.22, 0.16],
  cue: 15.38,
  clutch: 0.36,
  look: 0.49,
  pitch: 0.79,
  brace: 0.41,
  answer: [2, 0.31, 1.7, 0.63],
  gesture: [1, 0.057, 0.042, 0.16, -0.069],
  expression: [0.43, -0.25, 0.13, 0.37],
  voice: 'sigh',
  rate: 0.94,
  breath: 3.89,
  gain: 0.068,
}

const { sin, cos, PI } = Math
const bell = (d) => Math.exp(-d * d)
const linen = color(0xe7ddc5)
const thread = color(0xa89e88)
const cream = color(0xfff5e2)
const umber = color(0x241c17)
const hairLight = color(0x5d4831)

function portrait(w, a) {
  const source = a.o.geometry
  const key = a.pose + a.k + (a.body.feminine ? 'f' : 'm')
  if (w.poses?.get(key) === a.o) w.poses.set(key, a.o.clone(false))
  const g = source.clone()
  g.sitter = a.body
  const { position: p, color: pigment, normal, joints: j } = g.attributes
  const { slot } = a.body.face
  const local = new Array(p.count)
  const frame = a.b[28],
    inverse = a.b[29]
  const point = new Vector3()
  const tint = new Color()
  const ochre = color(0xca8e58)
  const warm = color(0xae6342)
  const shade = color(0x644537)
  const light = color(0xe2ae77)
  const { pelvis, theta, dip } = a.body
  for (let i = 0; i < p.count; i++) {
    const bone = j.getX(i)
    point.fromBufferAttribute(p, i)
    tint.fromBufferAttribute(pigment, i)
    if (bone >= slot && bone <= slot + 9) {
      point.applyMatrix4(inverse)
      const { x, y, z } = point
      const side = Math.abs(x)
      const front = clamp((z - 0.25) * 2.7)
      const brow = front * bell((x + 0.1) / 0.44) * bell((y - 0.325) / 0.18)
      const ear = bell((side - 0.715) / 0.081) * bell((z + 0.038) / 0.137)
      const malar = bell((side - 0.36) / 0.164) * bell((y + 0.179) / 0.098) * front
      const hollow = bell((side - 0.405) / 0.182) * bell((y + 0.383) / 0.139) * front
      const hinge = bell((side - 0.49) / 0.196) * bell((y + 0.545 + 0.27 * side) / 0.102)
      const bridge = front * bell(x / 0.093) * bell((y + 0.196) / 0.189)
      const chin = front * bell((x + 0.022) / 0.26) * bell((y + 0.737) / 0.119)
      const upperLip = front * bell(x / 0.172) * bell((y + 0.446) / 0.08)
      const corner = bell((side - 0.165) / 0.086) * bell((y + 0.497) / 0.104)
      point.x += Math.sign(x) * (0.028 * hinge + 0.021 * malar) - 0.026 * bridge
      point.y -= (0.025 - 0.041 * x) * corner + 0.024 * chin
      point.z += 0.045 * malar - 0.034 * hollow + 0.044 * bridge + 0.054 * chin - 0.024 * upperLip
      if (bone === slot && j.getY(i) === slot) local[i] = point.clone()
      point.applyMatrix4(frame)
      p.setXYZ(i, point.x, point.y, point.z)
      const skin = bone === slot || bone === slot + 8
      if (skin) {
        tint
          .lerp(ochre, 0.26)
          .lerp(warm, 0.24 * malar + 0.21 * ear)
          .lerp(light, 0.24 * brow + 0.24 * bridge + 0.11 * chin)
          .lerp(shade, (0.28 + 0.16 * (x < 0)) * hollow + 0.22 * hinge + 0.21 * corner + 0.13 * upperLip)
      }
    } else if (bone <= 2 && j.getY(i) <= 3) {
      const { x, y, z } = point
      const q = y - pelvis
      const h = cos(theta) * q + sin(theta) * z - dip * x
      const front = cos(theta) * z - sin(theta) * q
      const nape = clamp((-front - 0.009) * 28) * bell((h - 0.64) / 0.113)
      const shoulder = bell((Math.abs(x) - 0.135) / 0.083) * bell((h - 0.505) / 0.105)
      const tendon = nape * bell((x - 0.021 + 0.27 * (h - 0.655)) / 0.022)
      const groove = nape * bell((x + 0.012 + 0.21 * (h - 0.63)) / 0.019)
      const chest = clamp((front - 0.025) * 17) * bell((h - 0.396) / 0.126)
      const relief = 0.006 * tendon - 0.004 * groove
      p.setY(i, y + sin(theta) * relief)
      p.setZ(i, z - cos(theta) * relief)
      tint.lerp(ochre, 0.26 + 0.13 * chest).lerp(light, 0.12 * shoulder)
      tint.lerp(shade, 0.26 * groove + 0.065 * nape)
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }

  const indices = []
  const strips = Array.from({ length: 24 }, () => [])
  const strip = (y) => Math.max(0, Math.min(23, Math.floor((y + 0.28) * 36)))
  const covered = (i) => {
    const x = j.getX(i),
      y = j.getY(i)
    return (
      (x === slot && y === 2) ||
      (x > slot && x <= slot + 3) ||
      (x === slot && y >= slot + 4 && y <= slot + 6)
    )
  }
  const sourceIndex = source.index.array
  for (let i = 0; i < sourceIndex.length; i += 3) {
    const u = sourceIndex[i],
      v = sourceIndex[i + 1],
      k = sourceIndex[i + 2]
    if (covered(u) && covered(v) && covered(k)) continue
    indices.push(u, v, k)
    const x = local[u],
      y = local[v],
      z = local[k]
    if (!x || !y || !z) continue
    const peak = Math.max(x.y, y.y, z.y)
    const foot = Math.min(x.y, y.y, z.y)
    if (peak < -0.28 || foot > 0.38) continue
    for (let s = strip(foot); s <= strip(peak); s++) strips[s].push([x, y, z])
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  const old = source.attributes.normal
  // Preserve the normal field that joins the shoulders and upper arms.
  for (let i = 0; i < normal.count; i++) {
    if (j.getX(i) === slot || j.getX(i) === slot + 8) continue
    point.fromBufferAttribute(old, i)
    normal.setXYZ(i, point.x, point.y, point.z)
  }
  a.o.geometry = g

  const ray = new Ray()
  const hit = new Vector3()
  return (angle, height) => {
    ray.origin.set(0, height, -0.043)
    ray.direction.set(sin(angle), 0, cos(angle))
    let radius = 0
    for (const [x, y, z] of strips[strip(height)]) {
      if (ray.intersectTriangle(x, y, z, false, hit))
        radius = Math.max(radius, ray.origin.distanceTo(hit))
    }
    return radius
  }
}

function wetHair(m) {
  const { cpu } = m.world
  const scalp = (angle, f, lift = 0) => {
    const side = Math.abs(angle)
    const front = Math.max(0, cos(angle))
    const back = Math.max(0, -cos(angle))
    const edge =
      0.204 +
      0.11 * front -
      0.6 * back +
      0.16 * bell((side - 1.38) / 0.3) -
      0.175 * bell((angle - 0.82) / 0.19) +
      0.018 * cos(19 * angle) +
      0.014 * sin(31 * angle)
    const t = Math.acos(edge) * f
    const a = angle + (1 - f) * (0.32 + 0.12 * sin(2 * angle + 3 * f))
    const ripple = sin(t) * (0.013 * sin(21 * a + 3.1 * t) + 0.008 * sin(39 * a - 4.7 * t))
    return [
      (0.738 + lift + ripple) * sin(t) * sin(a),
      0.095 + (0.963 + lift * 0.55) * cos(t),
      -0.071 + (0.838 + lift + ripple) * sin(t) * cos(a),
    ]
  }
  const rows = cpu ? 22 : 33
  const sides = cpu ? 64 : 98
  rings(
    m,
    rows,
    sides,
    (j, a) =>
      scalp(a > PI ? a - TAU : a, Math.max(0.0001, 1 - Math.max(0, j - 1) / (rows - 2)), j ? 0 : -0.084),
    (x, y, z, i) => {
      const a = ((i % sides) * TAU) / sides
      const glint = bell((x - 0.29) / 0.48) * bell((y - 0.77) / 0.3)
      const brush = 0.48 + 0.52 * sin(21 * a + 2.2 * sin(y * 5.9 + a)) ** 2
      return umber
        .clone()
        .lerp(hairLight, (0.12 + 0.26 * glint) * brush)
        .multiplyScalar(0.84 + 0.14 * y)
    }
  )
  const count = cpu ? 39 : 78
  for (let i = 0; i < count; i++) {
    const grain = random(i, 802)
    const a = -PI + (TAU * (i + 0.38 * grain)) / count
    const start = 0.18 + 0.54 * random(i, 806)
    const end = 0.95 + 0.075 * grain
    const path = Array.from({ length: 10 }, (_, k) => {
      const t = k / 9
      const wave = (0.026 + 0.061 * grain) * sin(t * 5.71 + i * 0.68)
      return scalp(a + wave, start + (end - start) * t, -0.006 + 0.027 * sin(PI * t))
    })
    const dye = umber.clone().lerp(hairLight, 0.14 + 0.24 * grain)
    m.curl(path, [0.001, 0.01, 0.016, 0.009, 0.001], () => dye, cpu ? 11 : 15, cpu ? 4 : 6)
  }
}

// The strip touches the bridge and cheek, then pulls up past the exposed
// helix, narrows over the hair, and gathers into two folded ends.
function blindfold(m, skull) {
  const rows = m.world.cpu ? 11 : 17
  const sides = m.world.cpu ? 88 : 144
  const knotAngle = 2.1
  const ridge = (t, a) => {
    const fold = TAU * (2.24 * t + 0.11 * sin(3 * a) + 0.071 * sin(7 * a + 3 * t))
    return cos(fold) * 0.54 + 0.46 * sin(1.81 * fold + 0.61)
  }
  const ribbon = (angle, t) => {
    const front = Math.max(0, cos(angle))
    const brow = 0.219 - 0.19 * front ** 1.6 - 0.012 * sin(2 * angle) + 0.01 * sin(8 * angle)
    const halfWidth = 0.056 + 0.112 * front ** 1.35 + 0.013 * cos(3.5 * angle) * front
    const loose = 0.008 * sin(10 * angle + 0.4) + 0.004 * sin(23 * angle - 0.65)
    const h = brow + (t * 2 - 1) * halfWidth + loose * (0.17 + 0.83 * Math.abs(t * 2 - 1) ** 3)
    const browBone = 0.747 + 0.047 * bell(angle / 0.39) - 0.135 * Math.abs(sin(angle))
    const measured = skull(angle, h)
    const radius = measured + 0.034
    const aboveHair = 0.775 + 0.143 * Math.max(0, -cos(angle)) ** 1.49
    const cover = clamp((0.28 - cos(angle)) * 1.8)
    const support = Math.max(radius, browBone * front ** 3, radius + cover * (aboveHair - radius))
    const seam = (edge) => bell((t - edge) / 0.046)
    const lifted = support + 0.012 * ridge(t, angle) + 0.008 * (seam(0.06) + seam(0.94))
    return [lifted * sin(angle), h, -0.043 + lifted * cos(angle)]
  }
  rings(
    m,
    rows + 2,
    sides,
    (j, a) => {
      const point = ribbon(a > PI ? a - TAU : a, clamp((j - 1) / (rows - 1)))
      if (j === 0 || j === rows + 1) {
        point[0] *= 0.963
        point[2] = (point[2] + 0.043) * 0.963 - 0.043
      }
      return point
    },
    (_, y, z, i) => {
      const a = (TAU * (i % sides)) / sides
      const t = clamp((Math.floor(i / sides) - 1) / (rows - 1))
      const fiber = 0.47 * sin(114 * a + 15 * y) + 0.53 * cos(111 * t + 5 * z)
      const fold = ridge(t, a)
      const seam = Math.max(bell((t - 0.06) / 0.052), bell((t - 0.94) / 0.056))
      return linen
        .clone()
        .lerp(thread, clamp(0.19 - 0.21 * fold + 0.18 * seam))
        .lerp(cream, clamp(0.29 * fold + 0.15 * seam))
        .multiplyScalar(0.97 + 0.037 * fiber)
    }
  )

  const knot = ribbon(knotAngle, 0.61)
  const outward = new Vector3(sin(knotAngle), 0, cos(knotAngle))
  const around = new Vector3(cos(knotAngle), 0, -sin(knotAngle))
  const top = new Vector3(0, 1, 0)
  const at = (a, y, d) =>
    new Vector3(...knot)
      .addScaledVector(around, a)
      .addScaledVector(top, y)
      .addScaledVector(outward, d)
      .toArray()
  const gathered = (stations) =>
    sweep(
      m,
      stations.map(([a, y, d, width, thick]) => [
        ...at(1.08 * a, 1.15 * y, 1.13 * d),
        thick,
        1.12 * width,
      ]),
      (x, y, z) =>
        linen
          .clone()
          .lerp(thread, clamp(0.22 + 0.21 * sin(25 * x - 32 * y + 8 * z)))
          .lerp(cream, clamp(0.14 + 0.23 * cos(51 * z + 22 * y))),
      m.world.cpu ? 10 : 15,
      outward.toArray()
    )
  gathered([
    [-0.068, -0.022, -0.014, 0.037, 0.01],
    [-0.017, -0.006, 0.035, 0.062, 0.035],
    [0.024, 0.027, 0.061, 0.052, 0.046],
    [0.061, 0.053, 0.031, 0.041, 0.027],
    [0.076, 0.064, -0.002, 0.014, 0.007],
  ])
  gathered([
    [0.02, 0.022, 0.069, 0.039, 0.017],
    [0.032, 0.103, 0.075, 0.052, 0.016],
    [0.02, 0.196, 0.063, 0.053, 0.024],
    [-0.029, 0.224, 0.045, 0.041, 0.012],
    [-0.064, 0.199, 0.038, 0.024, 0.008],
    [-0.061, 0.148, 0.025, 0.004, 0.004],
  ])
  gathered([
    [0.041, 0.016, 0.046, 0.041, 0.018],
    [0.082, 0.007, 0.084, 0.057, 0.016],
    [0.152, -0.016, 0.096, 0.046, 0.012],
    [0.204, -0.009, 0.078, 0.047, 0.011],
    [0.225, -0.032, 0.058, 0.037, 0.006],
  ])
}

export function finish(w, a) {
  const skull = portrait(w, a)
  const m = new Model(w, a.u, a.v, 'Влажные пряди и полотняная повязка')
  wetHair(m)
  blindfold(m, skull)
  for (const g of m.shapes) {
    bind(g, a.body.face.slot)
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const wrap = mount(m, a.o, [0, 0, 0])
  if (w.flesh) wrap.material = w.flesh
  wrap.onBeforeRender = a.o.onBeforeRender
  // The pelvis bend moves the whole portrait past its bind-space bounds.
  wrap.frustumCulled = false

  a.eyesCovered = true
  a.restPitch = 0.63
  a.restYaw = -0.235
  a.restTilt = -0.09
  a.pitch = 0.6
  a.yaw = -0.235
  const hold = new Vector3(...a.body.face.origin).add(new Vector3(-0.27, -0.71, 0.97))
  const target = new Vector3()
  a.focusTarget = () => target.copy(hold).applyMatrix4(a.o.matrixWorld)
  const study = a.study
  const update = a.update
  const [period, at] = a.character.cue
  const breath = (t) => {
    const d = t - at - period * Math.round((t - at) / period)
    return pulse(d, -0.44, -0.19, -0.055, 0.15) - pulse(d, 0.12, 0.31, 0.52, 1.08)
  }
  a.study = (t) => {
    const cue = study(t)
    const sigh = breath(t)
    cue.yaw *= 0.17
    cue.pitch *= 0.3
    cue.tilt *= 0.36
    cue.incline = 0.24 * cue.incline - 0.008 * sigh
    cue.breath = 0.48 * cue.breath + 0.13 * sigh
    cue.smile = 0.58 * cue.smile - 0.074
    cue.part += 0.015 * Math.max(0, -sigh)
    return cue
  }
  a.update = (actor, t, eye, distance) => {
    // Hold the cheek against the palm while the jaw and chest release the sigh.
    a.pitch = 0.6 + 0.017 * sin(t * 1.63) - 0.019 * breath(t)
    a.yaw = -0.235 + 0.018 * sin(t * 0.79)
    a.lookTime = t
    update(actor, t, eye, distance)
  }
}
