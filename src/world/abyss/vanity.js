import { nativePalm } from '../nativeHand.js'
import { nativeTrunk } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { toad, croak } from './toad.js'
import { accents, resonator } from '../chorus.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { skinCage } from '../anatomy.js'
import { torsoStudy } from '../torso.js'
import { expression, plant } from '../acting.js'
import { period } from '../cycle.js'
import { digit, foot } from '../extremities.js'
import { fitPads } from '../footing.js'
import { sitter } from '../sitter.js'
import { assign, attach, bind, blink, chain, drift, pivot, pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const skin = 0xefd0ac
const sienna = color(0x724b2d)
const gold = color(0xc29251)
const linen = color(0xf0d8b2)
const grey = color(0x948779)
const { clamp, lerp, smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const neck = [-0.011, 0.731, -0.128]
const croakAt = 21.68
const gazePoint = new Vector3(),
  targetPoint = new Vector3()

// She leans on the near palm. The opposite hand lies along the thigh.
// Use one connected skin from the neck to the ankles and both wrists.
function figure(m) {
  const body = (m.body = {
    pose: 'sit',
    feminine: true,
    pelvis: 0.125,
    hips: 0,
    theta: -0.226,
    yaw: 0.19,
    dip: 0.054,
    arms: [],
    legs: [],
  })
  const course = [
    [0.173, 0.193, 0.139, -0.012],
    [0.204, 0.183, 0.131, -0.025],
    [0.258, 0.156, 0.125, -0.035],
    [0.313, 0.132, 0.111, -0.052],
    [0.36, 0.129, 0.11, -0.065],
    [0.405, 0.141, 0.114, -0.078],
    [0.45, 0.151, 0.12, -0.089],
    [0.487, 0.158, 0.124, -0.099],
    [0.519, 0.161, 0.123, -0.108],
    [0.55, 0.168, 0.113, -0.118],
    [0.572, 0.175, 0.109, -0.123],
    [0.596, 0.18, 0.099, -0.127],
    [0.618, 0.187, 0.091, -0.13],
    [0.639, 0.181, 0.086, -0.133],
    [0.656, 0.162, 0.079, -0.135],
    [0.669, 0.134, 0.074, -0.137],
    [0.68, 0.092, 0.068, -0.139],
    [0.703, 0.058, 0.059, -0.137],
    [0.744, 0.05, 0.057, -0.124],
    [0.79, 0.049, 0.056, -0.111],
    [0.817, 0.028, 0.035, -0.104],
  ]
  const torso = rings(
    m,
    course.length,
    24,
    (i, a) => {
      const [y, r, w, z] = course[i],
        t = smoothstep(y, 0.14, 0.63)
      const s = Math.sin(a),
        c = Math.cos(a),
        x = r * s
      const front =
        0.022 * bell(y - 0.249, 0.088) * bell(s, 0.83) +
        0.008 * bell(y - 0.612 - 0.036 * Math.abs(s), 0.016)
      const back = 0.012 * bell(y - 0.588, 0.09) * bell(Math.abs(s) - 0.52, 0.33) - 0.009 * bell(s, 0.16)
      return [
        x - 0.011 * t,
        y + t * x * body.dip + 0.022 * c,
        z - x * t * body.yaw + c * (w + (c > 0 ? front : back)),
      ]
    },
    skin
  )
  bind(torso, 1, 2, (_, y) => smoothstep(y, 0.213, 0.536))
  const saddle = [
    [0, 0.128, 0.147],
    [0, 0.053, 0.104],
    [0, 0.002, 0.048],
    [0, -0.008, -0.051],
    [0, 0.026, -0.117],
    [0, 0.105, -0.15],
  ]
  const limbs = []
  for (const d of [-1, 1]) {
    const x = d * 0.092,
      lift = d < 0 ? 0.046 : 0
    const thigh = d < 0 ? 19 : 22
    const hip = [x, 0.124, 0],
      knee = [x, 0.111 + lift, 0.405],
      ankle = [0.087 * d, 0.106, 0.812 - 0.043 * lift]
    const leg = sweep(
      m,
      [
        // The thighs nearly meet along their inner edges. Carry the extra
        // width outwards to keep the two surfaces from crossing.
        [x + 0.004 * d, 0.093, 0.156, 0.095, 0.1],
        [x + 0.004 * d, 0.098, 0.183, 0.095, 0.101],
        [x + 0.002 * d, 0.104 + lift * 0.33, 0.207, 0.091, 0.094],
        [x, 0.107 + lift * 0.66, 0.283, 0.077, 0.079],
        [x, 0.111 + lift * 0.9, 0.36, 0.062, 0.069],
        [...knee, 0.06, 0.071],
        [x, 0.108 + lift * 0.94, 0.45, 0.051, 0.057],
        [x + 0.005 * d, 0.087 + lift * 0.63, 0.512, 0.062, 0.066],
        [x + 0.006 * d, 0.074 + lift * 0.32, 0.565, 0.061, 0.066],
        [x, 0.074 + lift * 0.14, 0.63, 0.051, 0.053],
        [x, 0.089, 0.714, 0.035, 0.039],
        [ankle[0], 0.101, 0.781, 0.03, 0.034],
        [...ankle, 0.034, 0.035],
        [ankle[0], 0.102, ankle[2] + 0.029, 0.029, 0.03],
        [ankle[0], 0.093, ankle[2] + 0.047, 0.004, 0.004],
      ],
      skin,
      20,
      [0, 1, 0]
    )
    chain(leg, 20, [thigh, thigh + 1, thigh + 2], [0.29, 0.43, 0.9])
    limbs.push({ g: leg, n: 20, cut: 0, side: d, curve: saddle })
    body.legs.push({ hip, knee, ankle, thigh, d })
    const start = m.shapes.length
    foot(m, ankle, false, d, skin, false)
    // Roll off the sole onto the heel. Let one instep fall outwards.
    for (const g of m.shapes.slice(start)) {
      g.translate(-ankle[0], -ankle[1], -ankle[2])
        .rotateX(d < 0 ? -1.04 : -0.857)
        .rotateZ(-d * 0.25)
        .translate(...ankle)
      const p = g.attributes.position
      if (g === m.shapes[start]) {
        g.computeBoundingBox()
        const drop = g.boundingBox.min.y
        for (let i = 0; i < p.count; i++)
          p.setY(i, p.getY(i) - drop * (1 - smoothstep(p.getY(i), drop, 0.092)))
        g.computeVertexNormals()
      }
      bind(g, thigh + 2)
    }
    const support = d > 0
    const shoulder = support ? [0.151, 0.615, -0.161] : [-0.17, 0.598, -0.098]
    const elbow = support ? [0.258, 0.327, -0.19] : [-0.229, 0.388, 0.099]
    const wrist = support ? [0.281, 0.029, -0.114] : [-0.144, 0.229, 0.293]
    const id = support ? 16 : 13
    const row = (a, b, t, r, h = r) => [...a.map((v, i) => v + (b[i] - v) * t), r, h]
    const arm = sweep(
      m,
      [
        // Leave the armpit clear where the far arm reaches forwards.
        row(shoulder, elbow, support ? 0.203 : 0.257, 0.057, 0.062),
        row(shoulder, elbow, support ? 0.3 : 0.34, 0.055, 0.059),
        row(shoulder, elbow, 0.41, 0.048, 0.053),
        row(shoulder, elbow, 0.7, 0.041, 0.045),
        row(shoulder, elbow, 0.935, 0.036),
        [...elbow, 0.038, 0.041],
        row(elbow, wrist, 0.14, 0.042, 0.045),
        row(elbow, wrist, 0.3, 0.043, 0.042),
        row(elbow, wrist, 0.54, 0.035, 0.036),
        row(elbow, wrist, 0.78, 0.027, 0.028),
        [...wrist, 0.024, 0.021],
        row(elbow, wrist, 1.042, 0.013),
      ],
      skin,
      20
    )
    chain(arm, 20, [id, id + 1, id + 2], [0.32, 0.54, 0.915])
    limbs.push({ g: arm, n: 20, cut: 0, port: support ? 1 : 0 })
    body.arms.push({
      shoulder,
      elbow,
      wrist,
      knuckle: [wrist[0] + 0.03, wrist[1] - 0.014, wrist[2] + 0.074],
      id,
      finger: support ? 26 : 25,
      d,
    })
  }
  const study = torsoStudy(body, 2, m.world.cpu)
  const joined = skinCage(
    m,
    nativeTrunk(torso, supporting(true)),
    24,
    0,
    20,
    [
      [15, 8, 6, 7],
      [3, 8, 6, 7],
    ],
    limbs,
    (p, c, bones) => {
      const bone = bones[0][0]
      if (bone < 3 || bone === 19 || bone === 22) {
        const seat =
          bell(p.y - 0.092, 0.063) *
          bell(p.z + 0.064, 0.123) *
          (1 - smoothstep(Math.abs(p.x), 0.13, 0.205))
        p.y -= 0.015 * seat
        p.z -= 0.036 * seat
        study.model(p, c, bones)
        // Round the outside of each hip under the seated weight.
        // The two bearing surfaces still meet the ground under fitPads.
        const rim = (1 - smoothstep(p.y, 0, 0.085)) * (1 - smoothstep(p.z, -0.06, 0.122))
        p.x *= 1 - 0.114 * rim * smoothstep(Math.abs(p.x), 0.077, 0.195)
        p.z += 0.018 * rim * smoothstep(-p.z, 0.095, 0.174)
        p.y = Math.max(0.0001, p.y - 0.0015 * (1 - smoothstep(p.y, 0.004, 0.02)))
      }
      finishFlesh(p, c, bone)
    },
    // Keep the short arcs where the thighs fold into the lap intact.
    (p, bones) => (p.z < 0 || p.y > 0.211) && study.sharpen(p, bones)
  )
  // Sample the upper surface of the finished leg across the palm and
  // all five digits. Projecting after subdivision avoids floating tips.
  const top = joined.clone().rotateX(Math.PI / 2)
  const thigh = surfaceSampler(top, -0.49, -0.28)
  for (const arm of body.arms) palm(m, arm, thigh)
  return body
}

function finishFlesh(p, c, bone) {
  const x = Math.abs(p.x)
  const throat = bell(p.y - 0.664, 0.045) * bell(x, 0.075)
  let umber =
    0.177 * throat +
    0.19 * (1 - smoothstep(p.y, 0.014, 0.143)) +
    0.096 * bell(x - 0.151, 0.039) * bell(p.y - 0.49, 0.078)
  let rose = 0,
    light = 0
  // A narrow warm shadow where the abdomen meets the raised thigh.
  const lap = bell(p.y - 0.189 + 0.15 * p.x, 0.018) * bell(p.z - 0.14, 0.042) * bell(x - 0.078, 0.082)
  umber += 0.145 * lap
  rose += 0.072 * lap
  if (bone < 3) {
    const front = smoothstep(p.z + 0.25 * p.y + 0.15 * p.x, 0.036, 0.109)
    const rear = 1 - smoothstep(p.z, -0.2, -0.151)
    const side = bell(x - 0.121, 0.045) * bell(p.y - 0.36, 0.146)
    // Carry the light along the loaded shoulder blade, then back
    // towards the waist. The sternum under the toad stays in place.
    const blade =
      rear * bell(x - 0.081 - 0.19 * (p.y - 0.53), 0.046) * bell(p.y - 0.546 - 0.09 * p.x, 0.081)
    const spine = rear * bell(p.x + 0.013, 0.029) * bell(p.y - 0.481, 0.142)
    const lumbar = rear * bell(x - 0.067, 0.045) * bell(p.y - 0.383, 0.101)
    p.z -= (0.008 * blade + 0.005 * lumbar - 0.004 * spine) * smoothstep(p.y, 0.25, 0.36)
    // The panel has small umber touches on the breast and at the navel.
    const tip = bell(Math.abs(p.x + 0.009) - 0.092, 0.008) * bell(p.y - 0.519, 0.007)
    const navel = bell(p.x + 0.001, 0.009) * bell(p.y - 0.317, 0.011)
    // The breast beneath the lifted shoulder sits higher. Keep the
    // insect and its feet on the original central chest plane.
    const centre = p.x + 0.009
    const level = p.y - 0.518 - 0.11 * centre
    const outer = Math.abs(centre)
    const under =
      front * bell(level + 0.044 - 3 * (outer - 0.09) ** 2, 0.011) * bell(outer - 0.095, 0.038)
    const round = front * bell(level - 0.008, 0.031) * bell(outer - 0.098, 0.031)
    const lower =
      front * bell(p.y - 0.245 + 0.306 * outer - 0.098 * p.x, 0.018) * bell(outer - 0.088, 0.057)
    p.z += 0.004 * round - 0.002 * under - 0.002 * lower
    umber += 0.143 * under + 0.085 * lower
    rose += 0.067 * round + 0.074 * under
    light += 0.071 * round
    umber += 0.115 * side + 0.097 * spine + front * (0.28 * tip + 0.22 * navel)
    rose += 0.071 * side
    light +=
      0.13 * blade +
      0.08 * lumbar +
      front *
        (0.088 * bell(p.y - 0.311, 0.078) * bell(p.x + 0.04, 0.061) +
          0.104 * bell(p.y - 0.546, 0.028) * bell(x - 0.066, 0.044))
  } else if (bone < 19) {
    const elbow = bell(p.y - (p.x < 0 ? 0.388 : 0.327), 0.055)
    const near = smoothstep(p.x, 0.034, 0.178)
    const radial = bell(p.z + 0.149, 0.036) * bell(p.y - 0.221, 0.117) * near
    rose += 0.136 * elbow
    umber += 0.078 * elbow
    light += 0.084 * bell(p.y - 0.488, 0.12) * bell(x - 0.214, 0.032) + 0.133 * radial
  } else {
    // The light runs the length of the thighs, then breaks over the
    // kneecaps. Follow the extra height of the lifted knee.
    const knee = bell(p.z - 0.403, 0.046)
    const top = smoothstep(p.y - (p.x < 0 ? 0.046 : 0), 0.108, 0.166)
    const ridge = top * bell(x - 0.088, 0.044)
    p.y += 0.006 * ridge * knee
    const shin = bell(x - 0.083, 0.036) * bell(p.z - 0.607, 0.12) * smoothstep(p.y, 0.085, 0.13)
    light += ridge * (0.151 * bell(p.z - 0.26, 0.143) + 0.086 * knee) + 0.128 * shin
    rose += 0.127 * knee + 0.084 * bell(p.z - 0.8, 0.03)
    umber += 0.184 * bell(x, 0.034) * bell(p.z - 0.185, 0.143)
  }
  const grain = fb(28 * p.x + 4 * p.z, 8 * p.y - 6 * p.x)
  const stroke = fb(9 * p.x - 24 * p.z, 19 * p.y + 5 * p.x)
  const wash = 0.981 + light - umber + 0.045 * grain + 0.031 * stroke
  c.multiplyScalar(wash)
  c.y *= 1 - 0.73 * rose
  c.z *= 1 - rose
}

function palm(m, { wrist: [x, y, z], id, d }, thigh) {
  const start = m.shapes.length
  const support = d > 0
  const a = support ? 0.472 : 0.345,
    c = Math.cos(a),
    s = Math.sin(a)
  const point = (l, w, h) => {
    const px = x + c * w * d + s * l,
      pz = z - s * w * d + c * l
    const floor = support ? -0.0011 : thigh(px, -pz, 0.197)
    return [px, y + (floor + h - y) * smoothstep(l, -0.013, 0.051), pz]
  }
  sweep(
    m,
    [
      [-0.012, 0.018, 0.019],
      [0.008, 0.025, 0.022],
      [0.032, 0.033, 0.02],
      [0.061, 0.041, 0.016],
      [0.079, 0.039, 0.014],
      [0.09, 0.029, 0.01],
      [0.096, 0.014, 0.003],
    ].map(([l, r, h]) => [...point(l, 0, h + 0.001), r, h]),
    skin,
    18,
    [0, 1, 0]
  )
  nativePalm(m.shapes.at(-1), supporting(true), 18, d)
  for (let j = 0; j < 4; j++) {
    const r = 0.011 - 0.0007 * j
    const length = [0.078, 0.088, 0.081, 0.063][j]
    digit(
      m,
      (t) =>
        point(
          0.074 + t * length,
          (j - 1.5) * (0.019 + t * (support ? 0.012 : 0.004)),
          r * (1.3 - 0.69 * t) + 0.003 * Math.sin(Math.PI * t)
        ),
      r,
      skin,
      [0, 1, 0],
      0.86,
      1,
      j + 1
    )
  }
  digit(
    m,
    (t) => point(0.021 + 0.087 * t, -0.014 - 0.045 * t + 0.01 * t * t, 0.022 - 0.013 * t),
    0.015,
    skin,
    [0, 1, 0],
    0.86,
    1,
    0
  )
  assign(m, start, id + 2)
}

function visage(m) {
  const first = m.shapes.length
  sitter(
    m,
    [-0.018, 0.854, -0.093],
    2,
    [0.145, -0.098, 0.142],
    {
      size: 0.129,
      skin,
      wig: 0x573322,
      length: 2.71,
    },
    { tension: 0.25, lean: 0.16, flush: 0.62 }
  )
  const face = m.faces[0],
    q = new Vector3(),
    pigment = color(0)
  // Long oval jaw, cool shadow under the eyes, copper light in the waves.
  for (const g of m.shapes.slice(first)) {
    const { position: p, color: c, joints } = g.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      pigment.fromBufferAttribute(c, i)
      if (hair) {
        const wave = q.x - 0.067 * Math.sin(q.y * 6)
        const stroke = fb(14 * wave + 8 * q.z, 1.6 * q.y)
        const ribbon = bell(wave - 0.57, 0.091) * bell(q.y + 0.25, 1.01)
        const crown = bell(q.y - 0.54, 0.117) * smoothstep(q.z, -0.39, 0.35)
        pigment.lerp(sienna, 0.17 + 0.1 * stroke).lerp(gold, 0.37 * ribbon + 0.22 * crown)
      } else {
        const front = smoothstep(q.z, 0.21, 0.54)
        const eye = front * bell(Math.abs(q.x) - 0.26, 0.21) * bell(q.y + 0.043, 0.09)
        const cheek = front * bell(q.x - 0.34, 0.19) * bell(q.y + 0.156, 0.13)
        const nose = front * bell(q.x, 0.077) * bell(q.y + 0.14, 0.19)
        if (g === m.shapes[first]) pigment.lerp(grey, 0.23 * eye).lerp(linen, 0.19 * cheek + 0.14 * nose)
        pigment.multiplyScalar(1 - 0.13 * eye)
        q.x *= 1 - 0.069 * smoothstep(-q.y, 0.3, 0.91)
        q.y -= 0.056 * smoothstep(-q.y, 0.32, 0.94)
      }
      c.setXYZ(i, pigment.r, pigment.g, pigment.b)
      q.multiplyScalar(face.h).applyMatrix4(face.frame)
      if (hair) {
        // The long locks clear the shoulder as the head bows. The lowest
        // wave comes back towards the shoulder blade.
        const back = -0.237 - 0.049 * Math.cos(6.2 * q.x) + 0.018 * Math.sin(q.y * 33 + q.x * 11)
        q.z -= smoothstep(0.831 - q.y, 0.009, 0.185) * Math.max(0, q.z - back) * 0.91
      }
      p.setXYZ(i, q.x, q.y, q.z)
    }
    g.computeVertexNormals()
  }
  face.voice = ['sigh', 7.1, 0.089, period, 1.14, 'silk']
  face.breathAt = 18.67
  face.breathPeriod = period
  return face
}

function gaze({ b, id, o, body: { face, arms } }, seconds, reflection) {
  const t = seconds % period,
    active = pulse(t, 4, 5.2, 26.8, 28)
  const startle = pulse(t, 15.74, 16.08, 16.33, 17.66)
  const draw = pulse(t, 17.14, face.breathAt, 18.84, 21.53)
  const lower = pulse(t, 18.72, 20.34, 23.24, 26.13)
  const blinkAtSplash = pulse(t, 15.79, 15.88, 16.03, 16.28)
  const settle = pulse(t, 16.26, 16.74, 17.02, 18.36)
  const checkToad = 0.66 * pulse(t - croakAt, 0.12, 0.74, 1.56, 2.86)
  const checkMirror = reflection
    ? 0.48 * (pulse(t, 5.05, 6.46, 14.54, 15.74) + pulse(t, 23.81, 25.11, 25.74, 27.59))
    : 0
  const glance = active * drift(t, id, 19, 3.93)
  const air = active * Math.sin(1.36 * t + 0.17 * Math.sin(0.7 * t))
  pivot(
    b[2],
    b[1],
    [0, 0.244, -0.041],
    -0.021 * draw - 0.008 * air,
    0.024 * startle,
    0.012 * lower,
    0,
    0.009 * draw + 0.003 * air
  )
  croak(b, t)
  // Keep one palm on the floor and one on the thigh. Solve each elbow
  // from the moving shoulder instead of fixing the whole forearm.
  for (const { id, shoulder, elbow, wrist } of arms)
    plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2].identity(), undefined, true)
  for (let j = 19; j <= 26; j++) b[j].identity()
  const focus = checkMirror + checkToad
  let pitch = 0,
    yaw = 0
  if (focus > 0) {
    gazePoint.set(0, 0, 0)
    if (checkMirror > 0) {
      reflection.localToWorld(targetPoint.set(0.065, -0.07, 0.24))
      gazePoint.addScaledVector(o.worldToLocal(targetPoint), checkMirror)
    }
    if (checkToad > 0) {
      targetPoint.set(-0.005, 0.661, 0.004).applyMatrix4(b[28])
      gazePoint.addScaledVector(targetPoint, checkToad)
    }
    gazePoint.multiplyScalar(1 / focus).sub(targetPoint.fromArray(face.origin).applyMatrix4(b[2]))
    const { x, y, z } = gazePoint
    pitch = clamp(Math.atan2(-y, Math.hypot(x, z)) - face.angles[0], -0.6, 0.9)
    yaw = clamp(Math.atan2(x, z) - face.angles[1], -0.75, 0.75)
  }
  pivot(
    b[face.slot],
    b[2],
    neck,
    0.15 * lower - 0.082 * startle - 0.038 * draw + 0.17 * focus * pitch,
    0.128 * startle + 0.024 * glance + 0.25 * focus * yaw,
    0.065 * lower - 0.09 * startle
  )
  expression(
    b,
    face,
    Math.max(active * blink(t, id), blinkAtSplash, 0.21 + 0.5 * lower + 0.21 * settle),
    lerp(0.17 * glance + 0.71 * startle, clamp(1.45 * yaw, -0.92, 0.92), focus),
    lerp(-0.29 - 0.48 * lower + 0.32 * draw, clamp(-1.4 * pitch, -0.94, 0.94), focus),
    0.52 * startle - 0.39 * lower - 0.22 * settle,
    -0.27 - 0.18 * draw,
    0.065 + 0.41 * draw + 0.23 * startle,
    0.26 * checkToad + 0.21 * settle,
    0.17 * startle - 0.16 * settle
  )
}

export function vanity(w, u, v, reflection) {
  const m = new Model(w, u - 33, v + 6, 'Перед выпуклым зеркалом')
  const body = figure(m)
  body.face = visage(m)
  toad(m)
  assign(m, 0, 0)
  const mesh = m.place(1.63, -0.895)
  mesh.material = w.flesh
  mesh.geometry.sitter = body
  if (w.ground) fitPads(w.ground, mesh, 0.103, 0.32, 0)
  const reflect = reflection?.bindReflection(body.face)
  mesh.actor = attach(
    w,
    mesh,
    (a, t) => {
      gaze(a, t, reflection)
      reflect?.(a.b)
    },
    {
      body,
      pose: 'sit',
      u: m.u,
      v: m.v,
      k: 2,
      collider: w.blocks?.length,
    }
  )
  w.block(mesh.position.x, mesh.position.z, 0.184 * mesh.scale.y)
  const rasp = resonator(w, 'toad', mesh, [-0.011, 0.636, 0.042])
  w.animate.push(accents(w, 'toad', rasp, period, [croakAt]))
  return mesh
}
