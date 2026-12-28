import { cueSpeed } from '../events.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const copper = color(0xb5592e),
  honey = color(0xdd9552),
  peat = color(0x69402b),
  soot = color(0x2d231d),
  flax = color(0xf8e7c7)
const nose = 24,
  rise = -0.106,
  advance = 0.078

// Tuck the belly behind a deep brisket and draw the throat in under the chin.
// Keep the entire seat between the withers and rump on its original surface.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.57, 0.844) * ease(y, 1.41, 2.119)
    const belly = bell((x + 0.219) / 0.419) * (1 - ease(y, 0.96, 1.27))
    const blade = bell((x - 0.627 + 0.47 * (y - 1.22)) / 0.129) * bell((y - 1.24) / 0.298)
    const thigh = bell((x + 0.74 - 0.309 * (y - 1.36)) / 0.194) * bell((y - 1.299) / 0.315)
    const groove = bell((x + 0.399 + 0.31 * (y - 1.262)) / 0.147) * bell((y - 1.245) / 0.201)
    const contour = (0.019 * blade + 0.017 * thigh - 0.014 * groove) * (1 - ease(y, 1.093, 1.28))
    p.setXYZ(
      i,
      x + neck * (advance - 0.28 * (x - 0.974)),
      y + rise * neck + 0.089 * belly * ease(y, 0.71, 0.936),
      z * (1 - 0.191 * neck) + Math.sign(z) * ease(Math.abs(z), 0.047, 0.245) * contour
    )
    const grain = Math.cos(47 * x + 21 * z - 3 * Math.sin(14 * y)) * Math.sin(61 * y + 11 * x)
    const bib = ease(x + 0.026 * grain - 0.44 * Math.abs(z), 0.942, 1.054) * ease(y, 1.431, 1.732)
    const mirror = ease(-x - 0.47 * Math.abs(z) - 1.16 * (y - 1.266) ** 2 + 0.024 * grain, 0.813, 0.945)
    const leg = 1 - ease(y + 0.029 * grain, 0.278, 0.895)
    const nape = ease(y, 1.39, 1.78) * bell((x - 0.74) / 0.117)
    dye
      .copy(copper)
      .lerp(honey, clamp(0.74 * blade + 0.63 * thigh + 0.29 * neck))
      .lerp(peat, clamp(0.61 * groove + 0.81 * leg + 0.67 * nape))
      .lerp(flax, Math.max(mirror, 0.95 * bib, 0.91 * belly, 0.39 * leg * bell(z / 0.244)))
      .multiplyScalar(1 + 0.072 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// The pearling is strongest close to the basal rosette. The upper fork
// tips back, opposite the short brow tine. Each side has just three tips.
function fork(m, d) {
  const stations = [
    [-0.056, 0.093, 0.099, 0.062],
    [-0.065, 0.155, 0.117, 0.068],
    [-0.067, 0.175, 0.123, 0.083],
    [-0.066, 0.204, 0.126, 0.061],
    [-0.066, 0.25, 0.139, 0.048],
    [-0.054, 0.322, 0.154, 0.044],
    [-0.033, 0.424, 0.179, 0.045],
    [-0.047, 0.487, 0.188, 0.034],
    [-0.069, 0.566, 0.204, 0.033],
    [-0.061, 0.649, 0.213, 0.036],
    [-0.039, 0.712, 0.216, 0.026],
    [-0.013, 0.806, 0.203, 0.017],
    [0.027, 0.89 + d * 0.024, 0.181, 0.001],
  ]
  const axis = ([x, y, z]) => [x + 0.046 * d * y, y, d * z]
  const bone = (x, y, z) =>
    color(0x573921)
      .lerp(honey, 0.22 + 0.109 * Math.sin(174 * x + 59 * z + 25 * y))
      .lerp(flax, 0.86 * ease(y, 0.698, 0.885))
  bind(
    rings(
      m,
      stations.length,
      20,
      (j, a) => {
        const [x, y, z] = axis(stations[j])
        const rough = 1 - ease(y, 0.245, 0.682)
        const r =
          stations[j][3] *
          (1 + rough * (0.137 * Math.sin(6 * a + 0.41 * j) + 0.114 * Math.cos(9 * a + 2 * j)))
        return [x + r * Math.sin(a), y + rough * 0.006 * Math.cos(a * 4 + j), z + r * Math.cos(a)]
      },
      bone
    ),
    4
  )
  const tine = (path) => {
    const points = path.map(axis)
    const [u, v, w] = points.at(-1)
    bind(
      m.curl(
        points,
        [0.033, 0.026, 0.015, 0.001],
        (x, y, z) => bone(x, y, z).lerp(flax, 0.86 * bell(Math.hypot(x - u, y - v, z - w) / 0.084)),
        14,
        9
      ),
      4
    )
  }
  tine([stations[6], [0.055, 0.493, 0.173], [0.118, 0.559, 0.151], [0.161, 0.648, 0.136]])
  tine([stations[9], [-0.124, 0.693, 0.235], [-0.178, 0.756, 0.244], [-0.211, 0.824, 0.233]])
}

// Splay the two pointed toes towards the front. Keep the coronet, hoof
// joint and the height of the sole for the shared ground probes.
function toes(g) {
  const p = g.attributes.position,
    x = p.getX(0),
    z = p.getZ(0)
  return [-1, 1].map((d) => {
    const toe = g.clone()
    const { position: q, color: c } = toe.attributes
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - x,
        h = p.getY(i)
      q.setXYZ(
        i,
        x + u * 0.899,
        h,
        z + d * (0.031 + 0.046 * u - 0.068 * h) + (p.getZ(i) - z) * (0.439 - 1.19 * u)
      )
      const cleft = d * (p.getZ(i) - z) < 0
      const dye = color(0x27211c).lerp(peat, clamp(3.84 * h + (cleft ? 0 : 0.12)))
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    toe.computeVertexNormals()
    return toe
  })
}

export function roe(m, beast) {
  const { reach, eye } = beast
  const frame = new Matrix4()
    .makeRotationFromEuler(new Euler(0, 0.156, -0.053, 'YXZ'))
    .scale(new Vector3(0.778, 0.778, 0.778))
    .setPosition(reach + advance, eye + rise, 0)
  const local = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame).toArray()
  const dye = color(0)
  m.shapes = m.shapes.flatMap((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) coat(g)
    if (joint >= 12 && p.getY(0) < 0.03) return toes(g)
    if (joint === 10) {
      // A roe's tail is nearly hidden in the pale rump patch.
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        p.setXYZ(i, -0.907 + 0.649 * (x + 0.907), 1.555 + 0.539 * (y - 1.555), 0.701 * z)
        dye.copy(flax).lerp(copper, ease(y, 1.461, 1.574))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
      g.computeVertexNormals()
    }
    if (joint < 4 || joint > 9) return g
    g.translate(-reach, -eye, 0)
      .rotateY(-0.227)
      .rotateZ(-0.084)
      .scale(1 / 0.826, 1 / 0.826, 1 / 0.826)
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > 0.35 || g.boundingBox.min.y > 0.117) return []
    }
    const face = joint === 4 && p.count > 1000
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      dye.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = clamp((Math.abs(z) - 0.132 + 0.718 * (y - 0.081)) / 0.538)
        p.setXYZ(
          i,
          x - 0.046 * tip,
          y + 0.187 * tip + 0.19 * (y - 0.081 - 0.231 * tip),
          z + Math.sign(z) * 0.02 * tip
        )
        dye.lerp(copper, 0.22).lerp(soot, 0.91 * ease(tip, 0.735, 0.979))
      } else {
        const bridge = ease(x, 0.153, 0.49)
        p.setXYZ(i, x - 0.043 * bridge, y + 0.033 * bridge, z * (0.97 - 0.188 * bridge))
        if (joint === 4) {
          const pad = bell((x - 0.485) / 0.09) * bell((y + 0.277) / 0.072)
          j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.43 * pad) * ease(Math.abs(z), 0.017, 0.094)))
        }
        if (face || joint === 5) {
          const brow = bell((x - 0.083) / 0.122) * bell((y - 0.076) / 0.045)
          const orbit = bell((x - 0.106) / 0.144) * bell((y + 0.016) / 0.063)
          const forehead = bell((x - 0.063) / 0.173) * bell(z / 0.152) * ease(y, -0.087, 0.083)
          const chin = ease(-y - 0.31 * x, 0.157, 0.243) * ease(x, 0.098, 0.28)
          const band = bell((x - 0.369) / 0.059) * bell((y + 0.244) / 0.153)
          dye
            .copy(honey)
            .lerp(peat, clamp(0.88 * forehead + 0.67 * orbit + 0.42 * bridge))
            .lerp(flax, Math.max(0.89 * brow, 0.84 * band, 0.94 * chin))
            .lerp(
              soot,
              joint === 5
                ? ease(y + 0.39 * x, -0.231, -0.149)
                : ease(x - 0.29 * Math.abs(y + 0.28), 0.39, 0.477)
            )
        } else if (joint === 4) {
          if (x > 0.376) dye.lerp(soot, 0.725)
          else if (y > 0.058) dye.lerp(honey, 0.71)
          else dye.lerp(peat, 0.76)
        }
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    g.applyMatrix4(frame)
    return g
  })
  const start = m.shapes.length
  for (const d of [-1, 1]) fork(m, d)
  bind(m.oval([0.366, -0.359, 0], [0.125, 0.035, 0.077], 0x5d2e24, [0, 0, -0.33], 16), 5)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(frame)
  beast.reach += advance
  beast.eye += rise
  beast.hinge = local(0.092, -0.173, 0)
  beast.ears = [-1, 1].map((d) => local(-0.096, 0.081, 0.132 * d))
  beast.voice = ['bark', 11.1, 0.151, 18.7, 0.859, 'huff']
  beast.voiceCue = [beast.voice[3], 3.52]
  beast.voicePoint = local(0.457, -0.243, 0)
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { beast, b, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, at],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - at) * voice[4] * cueSpeed(id, cycle)
  const soft = cycle % 3 === 1
  // Ears point first. Hold the chin up for two quick alarm barks,
  // then turn one ear back as the nose drops to catch another scent.
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.bark[2]
  const call = soft ? 0 : mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const huff = soft
    ? 0.53 * pulse(s, 0.104, 0.314, 0.395, 0.603) + pulse(s, 0.869, 1.079, 1.159, 1.508)
    : 0
  const alert = pulse(s, -0.733, -0.131, 0.703, 1.235)
  const scent = pulse(s, 1.08, 1.709, 2.36, 3.073)
  const step = (a.rideTime ?? t) * a.pace + phase
  const gait = (a.gaitWeight ?? 1) * Math.sin(2 * step + 0.311)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const tilt = 0.107 * drift(t, id, 38, 2.22) + 0.118 * scent
  pivot(
    b[4],
    b[3],
    [reach - 0.097, eye - 0.061, 0],
    tilt,
    0.145 * drift(t, id, 23, 2.491) + 0.242 * alert - 0.221 * scent,
    0.027 * gait + 0.153 * alert + 0.069 * call - 0.141 * huff - 0.194 * scent
  )
  pivot(b[5], b[4], beast.hinge, 0, 0, -0.013 * breath - 0.252 * call - 0.046 * huff)
  const swell = 0.031 * breath + 0.103 * call + 0.181 * huff + 0.067 * scent * (1 + Math.sin(19 * s))
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + swell, 1 + swell, 1 + swell)
    .setPosition(-x * swell, -y * swell, -z * swell)
    .premultiply(b[4])
  const shut = Math.max(blink(t, id + 33), 0.344 * call, 0.56 * huff)
  for (let i = 0; i < 2; i++) {
    const d = i * 2 - 1
    const flick = pulse((t + phase) % (3.439 + d * 0.588), 0.33, 0.45, 0.504, 0.739)
    const prick = pulse(s, -1.17 + d * 0.121, -0.806 + d * 0.121, 0.697, 1.44 + d * 0.392)
    const turn = drift(t, id, 44 + i, 1.619, 0.222)
    pivot(
      b[6 + i],
      b[4],
      beast.ears[i],
      d * (0.412 * flick - 0.137 * prick + 0.093 * turn),
      d * (0.203 * turn - 0.399 * flick + 0.211 * prick - 0.314 * i * scent),
      0.123 * flick + 0.102 * call
    )
    b[8 + i]
      .makeScale(1, 1 - 0.946 * shut, 1)
      .setPosition(0, (eye - 0.006) * 0.946 * shut, -0.012 * d * shut)
      .premultiply(b[4])
  }
}
