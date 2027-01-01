import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { Euler, MathUtils, Matrix4, Ray, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression, plant } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { ribbon } from '../eyes.js'
import { digit, foot } from '../extremities.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, bind, blink, chain, palette, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, surfaceSampler, sweep } from '../sculpt.js'

const skin = 0xd1a281
const faceSkin = 0xe5bf9b
const crown = 0x4b3c29
const { smoothstep } = MathUtils
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const section = (a, b, t, r, d) => [...blend(a, b, t), r, d]
const stations = [
  [-0.82, 0.221, 0.305, 0.199, -0.01],
  [-0.72, 0.22, 0.321, 0.214, -0.012],
  [-0.61, 0.232, 0.334, 0.209, -0.016],
  [-0.46, 0.256, 0.305, 0.19, -0.022],
  [-0.31, 0.27, 0.271, 0.177, -0.023],
  [-0.15, 0.261, 0.269, 0.174, -0.022],
  [0.02, 0.248, 0.294, 0.199, -0.016],
  [0.17, 0.241, 0.319, 0.228, -0.008],
  [0.31, 0.246, 0.346, 0.241, -0.005],
  [0.44, 0.257, 0.365, 0.243, 0.004],
  [0.56, 0.273, 0.377, 0.234, 0.011],
  [0.68, 0.293, 0.341, 0.216, 0.017],
  [0.79, 0.301, 0.282, 0.206, 0.017],
  [0.9, 0.309, 0.231, 0.211, 0.009],
  [1.005, 0.31, 0.222, 0.219, -0.003],
  [1.103, 0.296, 0.214, 0.212, -0.014],
  [1.204, 0.241, 0.186, 0.176, -0.027],
  [1.303, 0.199, 0.162, 0.136, -0.041],
  [1.388, 0.175, 0.145, 0.107, -0.049],
  [1.475, 0.157, 0.12, 0.081, -0.055],
]

function trunk(m, sides) {
  const body = rings(
    m,
    stations.length,
    sides,
    (i, angle) => {
      const [x, y, w, h, z] = stations[i]
      const a = Math.sin(angle)
      const v = Math.cos(angle)
      const side = Math.abs(a)
      const front = Math.max(0, v)
      const rear = Math.max(0, -v)
      const pec = (0.043 + 0.011 * a) * bell(x - 0.49 - 0.085 * a, 0.239) * bell(side - 0.51, 0.31)
      const breastbone = 0.025 * bell(x - 0.459, 0.28) * bell(a, 0.14)
      const ribs = 0.025 * bell(x - 0.065 - 0.228 * side, 0.137) * bell(side - 0.56, 0.37)
      const ribSteps =
        0.014 * bell(side - 0.65, 0.26) * bell(x - 0.17, 0.258) * Math.cos(29 * x - 7 * side)
      const clavicle = 0.024 * bell(x - 0.753 + 0.143 * side, 0.055) * bell(side - 0.51, 0.44)
      const navel = 0.02 * bell(a - 0.047, 0.146) * bell(x + 0.27, 0.069)
      const belly = 0.027 * bell(side - 0.312, 0.27) * bell(x + 0.361, 0.306)
      const crest = 0.032 * bell(side - 0.77, 0.16) * bell(x + 0.49 + 0.104 * side, 0.138)
      const tendon = 0.034 * bell(x - 1.106, 0.306) * bell(side - 0.39 - 0.66 * (x - 1.014), 0.151)
      const notch = 0.022 * bell(a + 0.03, 0.17) * bell(x - 0.787, 0.074)
      const larynx = 0.035 * bell(a + 0.014, 0.205) * bell(x - 1.149, 0.09)
      const blade = 0.045 * bell(side - 0.39 - 0.43 * (x - 0.15), 0.23) * bell(x - 0.457, 0.286)
      const lumbar = 0.023 * bell(x + 0.2, 0.28) * bell(a, 0.21)
      const sacrum = 0.023 * bell(x + 0.68, 0.28) * bell(side - 0.407, 0.25)
      const relief = pec + breastbone + ribs + ribSteps + clavicle + belly + crest + tendon + larynx
      return [
        x,
        y + h * v + front * (relief - navel - notch) - rear * (blade + sacrum - lumbar),
        z + w * a,
      ]
    },
    skin
  )
  modelTrunk(body, sides, { hip: 0, chest: 9, reach: 0.079, strength: 0.42, support: -1 })
  bind(body, 0, 2, (x, y) => smoothstep(x, -0.5, 0.58) * smoothstep(y, 0.045, 0.364))
  return body
}

const armPose = [
  {
    side: 1,
    bone: 13,
    shoulder: [0.574, 0.268, 0.329],
    elbow: [-0.054, 0.126, 0.463],
    wrist: [-0.665, 0.065, 0.457],
  },
  {
    side: -1,
    bone: 16,
    shoulder: [0.562, 0.25, -0.331],
    elbow: [-0.09, 0.108, -0.452],
    wrist: [-0.688, 0.078, -0.446],
  },
]

function arm(m, pose) {
  const { shoulder, elbow, wrist, side, bone } = pose
  const rows = [
    section(shoulder, elbow, 0.25, 0.137, 0.131),
    section(shoulder, elbow, 0.401, 0.129, 0.123),
    section(shoulder, elbow, 0.558, 0.116, 0.114),
    section(shoulder, elbow, 0.739, 0.099, 0.102),
    section(shoulder, elbow, 0.91, 0.082, 0.085),
    [...elbow, 0.083, 0.083],
    section(elbow, wrist, 0.13, 0.093, 0.09),
    section(elbow, wrist, 0.279, 0.099, 0.094),
    section(elbow, wrist, 0.438, 0.084, 0.08),
    section(elbow, wrist, 0.61, 0.069, 0.068),
    section(elbow, wrist, 0.795, 0.053, 0.052),
    section(elbow, wrist, 0.921, 0.046, 0.048),
    [...wrist, 0.044, 0.046],
    section(elbow, wrist, 1.061, 0.034, 0.037),
  ]
  const n = m.world.cpu ? 16 : 20
  const g = sweep(m, rows, skin, n)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / n)
    const [x, y, z, radius] = rows[j]
    const a = ((i % n) * TAU) / n
    const u = side * Math.cos(a)
    const top = Math.sin(a)
    const triceps = 0.013 * bell(j - 1.52, 1.7) * bell(u - 0.69, 0.42)
    const biceps = 0.016 * bell(j - 1.7, 1.5) * bell(top - 0.9, 0.4)
    const tendon = 0.008 * bell(j - 8.9, 3.1) * bell(u + 0.13, 0.25) * Math.max(0, top)
    const olecranon = 0.012 * bell(j - 4.96, 0.81) * bell(top + 1, 0.34)
    const gain = 1 + (triceps + biceps + tendon + olecranon) / radius
    p.setXYZ(i, x + (p.getX(i) - x) * gain, y + (p.getY(i) - y) * gain, z + (p.getZ(i) - z) * gain)
  }
  modelJoint(g, n, 5)
  chain(g, n, [bone, bone + 1, bone + 2], [0.256, 0.47, 0.929])
  m.body.arms.push({ shoulder })
  return { g, n, cut: 0, port: side > 0 ? 0 : 1 }
}

const legPose = [
  { side: 1, hip: [-0.78, 0.219, 0.158], knee: [-1.34, 0.356, 0.23], ankle: [-1.92, 0.103, 0.221] },
  {
    side: -1,
    hip: [-0.79, 0.227, -0.156],
    knee: [-1.381, 0.278, -0.205],
    ankle: [-1.862, 0.111, -0.237],
  },
]
const saddle = [
  [-0.862, 0.391, -0.006],
  [-0.902, 0.312, -0.007],
  [-0.925, 0.223, -0.008],
  [-0.916, 0.133, -0.009],
  [-0.869, 0.067, -0.01],
]

function leg(m, pose) {
  const { side, hip, knee, ankle } = pose
  const calf = section(knee, ankle, 0.37, 0.125, 0.107)
  calf[1] -= 0.021
  const rows = [
    section(hip, knee, 0.218, 0.184, 0.149),
    section(hip, knee, 0.313, 0.181, 0.156),
    section(hip, knee, 0.481, 0.165, 0.149),
    section(hip, knee, 0.65, 0.14, 0.125),
    section(hip, knee, 0.817, 0.116, 0.104),
    section(hip, knee, 0.945, 0.111, 0.105),
    [...knee, 0.116, 0.1],
    section(knee, ankle, 0.114, 0.095, 0.091),
    section(knee, ankle, 0.205, 0.11, 0.103),
    calf,
    section(knee, ankle, 0.516, 0.105, 0.097),
    section(knee, ankle, 0.663, 0.084, 0.078),
    section(knee, ankle, 0.866, 0.061, 0.054),
  ]
  const n = m.world.cpu ? 16 : 20
  const g = sweep(m, rows, skin, n)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / n)
    const [x, y, z, radius] = rows[j]
    const a = ((i % n) * TAU) / n
    const lateral = side * Math.cos(a)
    const top = Math.sin(a)
    const patella = 0.015 * bell(j - 6.05, 0.87) * bell(top - 0.99, 0.22)
    const quadriceps = 0.022 * bell(j - 2.71, 2.5) * bell(lateral - 0.56, 0.58) * Math.max(0, top)
    const tibia = 0.014 * bell(j - 10.4, 3.7) * bell(lateral + 0.22, 0.22) * Math.max(0, top)
    const heelTendon = 0.009 * bell(j - 13.7, 1.15) * bell(top + 1, 0.27)
    const gain = 1 + (patella + quadriceps + tibia + heelTendon) / radius
    p.setXYZ(i, x + (p.getX(i) - x) * gain, y + (p.getY(i) - y) * gain, z + (p.getZ(i) - z) * gain)
  }
  modelJoint(g, n, 6, true)
  bind(g, 0)
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, side, skin, false)
  placeParts(m, start, ankle, [-0.793, -1.48 - 0.23 * side, 0.089 * side], [1.42, 1.51, 1.53])
  assign(m, start, 0)
  for (const g of m.shapes.slice(start + 1)) {
    const { position, color } = g.attributes
    const p = new Vector3(),
      c = new Vector3()
    for (let i = 0; i < position.count; i++) {
      complexion(p.fromBufferAttribute(position, i), c.fromBufferAttribute(color, i))
      color.setXYZ(i, c.x, c.y, c.z)
    }
  }
  return { g, n, cut: 0, side, curve: saddle, foot: m.shapes[start] }
}

function palm(m, { wrist, side, bone }) {
  const start = m.shapes.length
  const point = (l, w, h) => [wrist[0] - l, wrist[1] - 0.121 * l + h, wrist[2] + side * (w - 0.127 * l)]
  const rows = [
    [-0.035, -0.001, 0.038, 0.036],
    [0.019, -0.005, 0.052, 0.04],
    [0.066, -0.008, 0.068, 0.035],
    [0.118, -0.013, 0.072, 0.034],
    [0.162, -0.013, 0.068, 0.028],
    [0.178, -0.013, 0.061, 0.017],
    [0.189, -0.013, 0.047, 0.005],
  ]
  const back = [0, 1, 0]
  const dye = side > 0 ? 0xa77550 : 0x8e6246
  sweep(
    m,
    rows.map(([l, h, r, d]) => [...point(l, 0, h), r, d]),
    (x, y, z) => {
      const l = wrist[0] - x
      const ridge = bell(l - 0.102, 0.064) * Math.sin(189 * (z - wrist[2]) + 12 * l)
      const flexion = bell(l - 0.155 - 0.25 * (z - wrist[2]), 0.017)
      return color(dye).multiplyScalar(
        0.966 + 0.062 * ridge - 0.063 * flexion + 0.07 * fb(87 * x, 113 * z)
      )
    },
    16,
    back
  )
  nativePalm(m.shapes.at(-1), supporting(), 16, side)
  for (let j = 0; j < 4; j++) {
    const l = [0.121, 0.139, 0.13, 0.102][j]
    const w = (1.5 - j) * 0.034
    digit(
      m,
      (t) =>
        point(
          0.16 - 0.005 * (j - 1) ** 2 + l * t,
          w * (1 + 0.17 * t) - 0.01 * t ** 2,
          -0.008 + (0.024 + 0.005 * j) * Math.sin(t * 2.58) - (0.016 + 0.004 * j) * t ** 3
        ),
      0.0193 - 0.0012 * j,
      dye,
      back,
      0.86,
      1,
      j + 1
    )
  }
  digit(
    m,
    (t) =>
      point(0.046 + 0.132 * t, 0.042 + 0.094 * t - 0.024 * t * t, 0.009 + 0.023 * Math.sin(2.97 * t)),
    0.025,
    dye,
    back,
    0.86,
    1,
    0
  )
  for (const g of m.shapes.slice(start))
    bind(g, bone + 2, bone + 12, (x) => smoothstep(wrist[0] - x, 0.143, 0.248))
}

function complexion(p, c) {
  const { x, y, z } = p
  const up = smoothstep(y, 0.14, 0.42)
  const near = smoothstep(z, -0.24, 0.36)
  const limb = 1 - smoothstep(x, -1.65, -0.51)
  const under = 1 - smoothstep(y, 0.029, 0.235)
  const arm = smoothstep(Math.abs(z), 0.341, 0.49)
  const socket = bell(x - 0.38, 0.22) * bell(Math.abs(z) - 0.331, 0.083) * (1 - up)
  const neck = bell(x - 1.037 + 0.157 * z, 0.188) * bell(z - 0.104, 0.138) * up
  const mottles = fb(33 * x - 13 * z, 32 * z + 22 * y) - 0.5
  const brush = fb(13 * x + 42 * z, 17 * y - 9 * x) - 0.5
  const ribs = bell(x - 0.171, 0.24) * bell(Math.abs(z) - 0.219, 0.092) * Math.cos(35 * x - 21 * z)
  const value = 0.84 + 0.21 * near + 0.1 * up - 0.58 * limb - 0.24 * under - 0.15 * socket
  c.multiplyScalar(value + 0.14 * mottles + 0.105 * brush + 0.037 * ribs - 0.16 * arm * (1 - up))
  c.y *= 1 - 0.169 * neck - 0.071 * limb
  c.z *= 1 - 0.288 * neck - 0.16 * limb + 0.06 * under
}

function likeness(m, floor) {
  const origin = [1.6, floor(1.6, -0.035) + 0.267, -0.035]
  const forward = new Vector3(-0.08, 0.909, 0.409).normalize()
  const up = new Vector3(1, 0.06, 0.033)
  up.addScaledVector(forward, -up.dot(forward)).normalize()
  const right = new Vector3().crossVectors(up, forward)
  const angles = new Euler().setFromRotationMatrix(new Matrix4().makeBasis(right, up, forward), 'YXZ')
  const start = m.shapes.length
  const h = 0.309
  studyHead(
    m,
    origin,
    1,
    [angles.x, angles.y, angles.z],
    {
      size: h,
      skin: faceSkin,
      wig: crown,
      length: 0.73,
    },
    { tension: 0.42, lean: 0.24, flush: 0.16 }
  )
  const face = m.faces[0]
  const { slot, frame, inverse } = face
  const head = m.shapes[start]
  const q = new Vector3()
  const headLocal = new Matrix4().makeScale(1.014 * h, h, h)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(headLocal.clone().invert().multiply(inverse))
  const sample = surfaceSampler(head, -0.64, -0.38)
  const jawWeight = (x, y, z) =>
    smoothstep(-y, 0.479, 0.555) * (1 - smoothstep(Math.abs(x), 0.076, 0.4)) * smoothstep(z, 0.264, 0.585)
  const span = 0.206
  const mouthShape = (t) => {
    const x = span * t
    const y = -0.49 - 0.011 * (1 - t * t) + 0.009 * t * Math.sin(8) + 0.006 * Math.cos(t * 6)
    return [x, y, sample(x, y, 0.68) + 0.005 + 0.019 * (1 - t * t)]
  }

  // Retain the sculpted lip rims. Replace the raised seam with the
  // dark interior between them and allow the chin to follow the jaw.
  m.shapes = m.shapes.filter((g, i) => i < start || g.attributes.joints.getX(0) !== slot + 9)
  for (const g of m.shapes.slice(start)) {
    const { position: p, color: c, joints } = g.attributes
    const hair = joints.getY(0) === 2
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const front = smoothstep(z, 0.16, 0.62),
        a = Math.abs(x)
      const grit = fb(63 * x + 7 * z, 47 * y - 18 * z) - 0.5
      if (hair) {
        const swept = bell(y - 0.43 + 0.53 * z, 0.39) * bell(a - 0.41, 0.33)
        const shade = 0.87 + 0.38 * swept + 0.18 * grit
        c.setXYZ(i, c.getX(i) * shade, c.getY(i) * (shade + 0.047), c.getZ(i) * (shade + 0.109))
      } else {
        const fatigue = front * bell(a - 0.271, 0.159) * bell(y + 0.038 + 0.164 * (a - 0.22), 0.052)
        const temple = front * bell(a - 0.536, 0.125) * bell(y - 0.123, 0.279)
        const cheek = front * bell(a - 0.359 + 0.039 * x, 0.138) * bell(y + 0.17, 0.096)
        const furrow = front * bell(a - 0.099 - 0.12 * (y - 0.29), 0.029) * bell(y - 0.252, 0.108)
        const stubble =
          front * smoothstep(-y, 0.483, 0.743) * (1 - 0.94 * bell(x, 0.221) * bell(y + 0.493, 0.129))
        const mouth = bell(x, 0.18) * bell(y + 0.49, 0.082)
        const crease = mouth * smoothstep(z, 0.57, 0.717)
        const underNose = front * bell(y + 0.319, 0.053) * bell(x, 0.237)
        const tint =
          1 -
          0.27 * fatigue -
          0.141 * temple -
          0.095 * furrow +
          0.093 * cheek -
          stubble * (0.16 + 0.14 * grit) +
          0.082 * grit
        c.setXYZ(
          i,
          c.getX(i) * tint,
          c.getY(i) * (tint - 0.104 * underNose),
          c.getZ(i) * (tint + 0.121 * stubble - 0.152 * underNose)
        )
        q.set(
          x * (1 - 0.073 * smoothstep(-y, 0.403, 0.833)),
          y + 0.035 * front * bell(x + 0.095, 0.12) * bell(y - 0.238, 0.084),
          z + cheek * 0.022 - 0.048 * temple - 0.014 * furrow
        )
        if (g === head) q.z -= 0.169 * crease
        p.setXYZ(i, q.x, q.y, q.z)
      }
    }
    if (joints.getX(0) === slot + 8 && p.count === 29 * 8) {
      bind(g, slot, slot + 8, (x, y, z, i) => {
        const v = Math.floor(i / 29) / 7
        const edge = 1 - smoothstep(Math.abs(x), 0.02, span)
        return edge + v * (jawWeight(x, y, z) - edge)
      })
    }
    g.computeVertexNormals()
  }
  bind(head, slot, slot + 8, jawWeight)

  const cavity = ribbon(
    m,
    28,
    8,
    (t, v) => {
      const [x, y, z] = mouthShape(t)
      return [x, y + 0.003 * (1 - 2 * v), z + (0.004 + 0.014 * Math.sin(v * Math.PI)) * (1 - t * t)]
    },
    (x, y, z, i) => {
      const v = Math.floor(i / 29) / 8
      return color(0x261611).lerp(
        color(0x895047),
        0.35 * v ** 4 + 0.23 * smoothstep(Math.abs(x), 0.09, 0.205)
      )
    }
  )
  bind(
    cavity,
    slot,
    slot + 8,
    (x, _y, _z, i) => (Math.floor(i / 29) / 8) * (1 - smoothstep(Math.abs(x), 0.02, span))
  )
  const teeth = m.shapes.length
  for (let j = -2; j <= 2; j++) {
    const x = 0.05 * j + 0.008
    const [, y, z] = mouthShape(x / span)
    m.oval(
      [x, y - 0.014 - 0.006 * Math.abs(j), z + 0.005],
      [0.024, 0.024 - 0.0018 * Math.abs(j), 0.016],
      j % 2 ? 0xc2a685 : 0xdcc4a2,
      [0, 0.24 * j, -0.03 * j],
      10
    )
  }
  assign(m, teeth, slot)
  const headWorld = frame.clone().multiply(headLocal)
  for (const g of m.shapes.slice(start)) {
    g.applyMatrix4(headWorld)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const f = floor(p.getX(i), p.getZ(i)) + 0.013
      p.setY(i, Math.max(f, p.getY(i)))
    }
    g.computeVertexNormals()
  }
  const mouth = new Vector3(...mouthShape(0)).applyMatrix4(headWorld)
  return { face, mouth }
}

// Find a point inside a particular facial or body triangle in the bind
// pose. Keep its barycentric weights so it rides the skinned surface.
function skinPoint(g, x, z) {
  const ray = new Ray(new Vector3(x, 2, z), new Vector3(0, -1, 0))
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    hit = new Vector3()
  const p = g.attributes.position
  let max = -Infinity
  let point
  for (let i = 0; i < g.index.count; i += 3) {
    const ids = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]
    a.fromBufferAttribute(p, ids[0])
    b.fromBufferAttribute(p, ids[1])
    c.fromBufferAttribute(p, ids[2])
    if (!ray.intersectTriangle(a, b, c, false, hit) || hit.y <= max) continue
    max = hit.y
    const total = b.clone().sub(a).cross(c.clone().sub(a)).length()
    const f = b.clone().sub(hit).cross(c.clone().sub(hit)).length() / total
    const h = c.clone().sub(hit).cross(a.clone().sub(hit)).length() / total
    point = { ids, weights: [f, h, 1 - f - h], height: max }
  }
  return point
}

function surfaceAnchor(g, x, z, bones, out) {
  const { ids, weights } = skinPoint(g, x, z)
  const { position, joints } = g.attributes
  const a = new Vector3(),
    b = new Vector3()
  return () => {
    out.set(0, 0, 0)
    for (let j = 0; j < 3; j++) {
      const i = ids[j]
      a.fromBufferAttribute(position, i)
      b.copy(a).applyMatrix4(bones[joints.getY(i)])
      a.applyMatrix4(bones[joints.getX(i)]).lerp(b, joints.getZ(i) / 255)
      out.addScaledVector(a, weights[j])
    }
  }
}

const nearNeck = [0.94, 0.16]
const farNeck = [1.11, -0.16]

function fitNeck(g) {
  const { position: p } = g.attributes
  for (let pass = 0; pass < 3; pass++) {
    const [near, far] = [nearNeck, farNeck].map(([x, z]) => 0.52 - skinPoint(g, x, z).height)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const influence = ([u, v]) => bell(x - u, 0.202) * bell(z - v, 0.145)
      p.setY(i, y + (near * influence(nearNeck) + far * influence(farNeck)) * smoothstep(y, 0.293, 0.452))
    }
  }
}

function ground(g, floor) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    p.setY(i, floor(x, z) + Math.max(0.008, p.getY(i)))
  }
  g.computeVertexNormals()
}

export function supine(w, root, floor) {
  const m = new Model(w, 1619, 891, 'Лежащий под гончими')
  const sides = w.cpu ? 24 : 28
  const quarter = sides / 4
  m.body = { arms: [] }
  const skinMesh = skinCage(
    m,
    trunk(m, sides),
    sides,
    0,
    stations.length - 1,
    [
      [quarter - 4, 7, 8, 5],
      [3 * quarter - 4, 7, 8, 5],
    ],
    [...legPose.map((pose) => leg(m, pose)), ...armPose.map((pose) => arm(m, pose))],
    complexion
  )
  fitNeck(skinMesh)
  armPose.forEach((pose) => palm(m, pose))
  for (const g of m.shapes) ground(g, floor)
  const { face, mouth } = likeness(m, floor)
  const bones = palette()
  const mesh = mount(m, root, [0, 0, 0])
  mesh.material = w.flesh
  mesh.userData.mouth = new Vector3()
  mesh.userData.chest = new Vector3()
  mesh.userData.jugular = new Vector3()
  mesh.userData.contacts = { near: new Vector3(), far: new Vector3() }
  mesh.userData.breathCue = [18, 3.24]
  mesh.userData.sighCue = [18, 11.03]
  const soundMouth = mesh.userData.mouth
  const anchors = [
    surfaceAnchor(skinMesh, 0.374, 0.005, bones, mesh.userData.chest),
    surfaceAnchor(skinMesh, 0.923, 0.022, bones, mesh.userData.jugular),
    surfaceAnchor(skinMesh, ...nearNeck, bones, mesh.userData.contacts.near),
    surfaceAnchor(skinMesh, ...farNeck, bones, mesh.userData.contacts.far),
  ]
  const plantedArms = armPose.map((pose) => {
    const onSlope = ([x, y, z]) => [x, floor(x, z) + y, z]
    return {
      ...pose,
      shoulder: onSlope(pose.shoulder),
      elbow: onSlope(pose.elbow),
      wrist: onSlope(pose.wrist),
    }
  })
  mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = bones
    material.uniformsNeedUpdate = true
  }
  const jaw = new Matrix4()
  const lowerMouth = new Vector3()
  const headPivot = [1.598, floor(1.598, -0.035) + 0.099, -0.035]
  const { slot } = face
  const move = (seconds) => {
    const t = ((seconds % 18) + 18) % 18
    const living = pulse(t, 1.07, 1.72, 16.22, 17.02)
    const draw = pulse(t, 2.22, 3.24, 3.47, 4.62)
    const recoil = pulse(t, 3.11, 3.36, 3.64, 4.21)
    const swallow = pulse(t, 4.44, 4.8, 4.88, 5.54) + 0.61 * pulse(t, 13.11, 13.57, 13.67, 14.38)
    const sigh = pulse(t, 9.25, 11.03, 11.24, 13.43)
    const look = pulse(t, 6.12, 7.28, 8.41, 9.53)
    const breath = (0.5 - 0.5 * Math.cos((TAU * (t - 2.3)) / 4.63)) * living
    const rise = 0.006 * breath + 0.017 * draw + 0.012 * sigh + 0.008 * swallow
    bones[2].makeTranslation(0, rise, 0)
    for (const { bone, shoulder, elbow, wrist, side } of plantedArms) {
      plant(bones, bone, shoulder, elbow, wrist, bones[2], bones[0])
      bones[bone + 2].identity()
      const flex = pulse(t, 3.15 + 0.2 * side, 3.59, 3.89, 5.12) + 0.48 * sigh
      pivot(
        bones[bone + 12],
        bones[0],
        [wrist[0] - 0.157, wrist[1] - 0.009, wrist[2]],
        0,
        0.063 * flex * side,
        -0.095 * flex
      )
    }
    pivot(
      bones[slot],
      bones[0],
      headPivot,
      0.018 * look - 0.031 * recoil + 0.023 * sigh,
      -0.038 * look + 0.019 * draw,
      0.016 * draw - 0.017 * sigh,
      0,
      0.009 * (draw + sigh + recoil)
    )
    const lids = Math.max(living * blink(t, 891), 0.49 * recoil, 0.83 * sigh)
    expression(
      bones,
      face,
      lids,
      0.13 + 0.68 * look - 0.41 * draw,
      -0.73 + 0.31 * look,
      0.24 + 0.63 * draw - 0.39 * sigh,
      -0.19 - 0.287 * recoil,
      0.27 + 0.57 * draw + 0.35 * sigh,
      0.171 + 0.17 * swallow,
      -0.219 + 0.51 * look
    )
    const part = 0.31 + 0.49 * draw + 0.3 * sigh + 0.075 * breath - 0.161 * swallow
    jaw.makeRotationX(0.19 * part).setPosition(0, -(0.081 + 0.074 * part) * face.h, 0.003)
    bones[slot + 8].copy(bones[slot]).multiply(face.frame).multiply(jaw).multiply(face.inverse)
    lowerMouth.copy(mouth).applyMatrix4(bones[slot + 8])
    soundMouth.copy(mouth).applyMatrix4(bones[slot]).lerp(lowerMouth, 0.5)
    anchors.forEach((update) => update())
  }
  move(0)
  w.animate.push(move)
  return mesh
}
