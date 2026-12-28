import { cueSpeed } from '../events.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const dark = color(0x2c261c),
  bark = color(0x5f492f),
  fawn = color(0xb78754),
  flax = color(0xf3e8c9)
const nose = 24

// Shadow runs down the side of the neck and into the flank. The lighter
// plane of the brisket stops just short of the jaw. Leave the seat intact.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = Math.abs(z)
    const neck = ease(y, 1.63, 2.23) * ease(x, 0.54, 0.819)
    const tuck = bell((x + 0.24) / 0.31) * bell((y - 0.98) / 0.185) * (1 - ease(y, 1.08, 1.21))
    const shoulder = bell((x - 0.617 + 0.44 * (y - 1.23)) / 0.145) * bell((y - 1.23) / 0.34)
    const thigh = bell((x + 0.739 - 0.36 * (y - 1.19)) / 0.213) * bell((y - 1.22) / 0.36)
    const shin = (1 - ease(y, 0.39, 0.895)) * ease(y, 0.143, 0.26)
    p.setXYZ(
      i,
      x + neck * (0.049 - 0.26 * (x - 0.961)),
      y + 0.077 * tuck,
      z * (1 - 0.156 * neck) - 0.165 * shin * (side - 0.251) * Math.sign(z) + 0.068 * neck
    )
    const stroke = Math.cos(48 * x + 13 * y + 6 * Math.sin(13 * z)) * Math.sin(53 * z - 19 * y)
    const shadow = ease(side, 0.081, 0.315) * ease(y, 0.78, 1.38)
    const chest = ease(x - 0.37 * side + 0.023 * stroke, 0.768, 1.063) * bell((y - 1.48) / 0.352)
    const underside = bell(x / 0.653) * bell((y - 0.934) / 0.147)
    const tendon = bell((side - 0.224) / 0.036) * (1 - ease(y, 0.42, 0.939))
    dye
      .copy(bark)
      .lerp(fawn, 0.431 * shoulder + 0.34 * thigh + 0.24 * neck)
      .lerp(dark, clamp(0.39 * shadow + 0.67 * (1 - ease(y, 0.099, 0.341))))
      .lerp(flax, Math.max(0.81 * chest, 0.53 * underside, 0.328 * tendon))
      .multiplyScalar(1 + 0.085 * stroke)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

function split(g) {
  const p = g.attributes.position,
    x = p.getX(0),
    z = p.getZ(0)
  return [-1, 1].map((d) => {
    const toe = g.clone()
    const { position: q, color: c } = toe.attributes
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - x,
        y = p.getY(i),
        v = p.getZ(i) - z
      q.setXYZ(
        i,
        x + u + 0.179 * Math.max(0, u),
        y,
        z + d * (0.025 + 0.065 * u - 0.037 * y) + v * (0.36 - 1.39 * u)
      )
      const dye = dark.clone().lerp(bark, 3.29 * y + 0.063 * Math.sin(123 * u))
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    toe.computeVertexNormals()
    return toe
  })
}

// Trace the two uneven beams from the eye line of gryph135. Their lower
// edges coincide in projection but the burrs and stems are separate in depth.
function rack(m, beast, local) {
  const point = (u, v, depth) => [beast.reach + (u - 677) / 152, beast.eye + (363 - v) / 152, depth]
  const tine = (path, r) => {
    const [a, b, c] = path.at(-1)
    bind(
      m.curl(
        path,
        r,
        (x, y, z) => {
          const groove = Math.cos(155 * x - 49 * y + 124 * z + Math.sin(19 * y))
          const tip = bell(Math.hypot(x - a, y - b, z - c) / 0.048)
          return dark
            .clone()
            .lerp(bark, 0.39 + 0.21 * groove + 0.094 * Math.sin(112 * y))
            .lerp(fawn, 0.33 * tip)
        },
        5 * path.length,
        path.length > 4 ? 10 : 7
      ),
      4
    )
  }
  const left = point(667, 216, -0.103),
    elbow = point(652, 158, -0.18),
    hook = point(627, 116, -0.238)
  const bud = point(637, 202, 0.012),
    crown = point(665, 126, -0.127)
  tine(
    [
      local(-0.057, 0.082, 0.084),
      point(683, 317, 0.066),
      point(691, 272, 0.048),
      point(681, 244, -0.019),
      left,
      point(658, 187, -0.131),
      elbow,
      crown,
      point(681, 112, -0.089),
      point(702, 107, -0.041),
    ],
    [0.034, 0.031, 0.025, 0.022, 0.019, 0.017, 0.014, 0.012, 0.008, 0.0006]
  )
  tine([left, bud, point(624, 187, 0.056), point(613, 182, 0.068)], [0.015, 0.011, 0.006, 0.0006])
  tine([bud, point(636, 189, 0.028), point(635, 182, 0.046)], [0.009, 0.006, 0.0005])
  tine([elbow, point(641, 151, -0.221), hook, point(625, 87, -0.199)], [0.015, 0.013, 0.009, 0.0006])
  tine([hook, point(631, 107, -0.256), point(636, 101, -0.254)], [0.007, 0.005, 0.0005])
  tine([crown, point(665, 118, -0.116), point(662, 110, -0.105)], [0.007, 0.005, 0.0004])
  const right = point(728, 229, -0.197),
    shoulder = point(753, 184, -0.268),
    top = point(755, 150, -0.277)
  const low = point(767, 223, -0.04),
    high = point(789, 156, -0.191)
  tine(
    [
      local(-0.057, 0.082, -0.084),
      point(689, 316, -0.041),
      point(695, 268, -0.093),
      right,
      point(740, 211, -0.251),
      shoulder,
      top,
      point(748, 128, -0.265),
      point(733, 114, -0.221),
    ],
    [0.034, 0.03, 0.024, 0.021, 0.018, 0.016, 0.012, 0.008, 0.0006]
  )
  tine([right, point(748, 226, -0.128), low, point(780, 204, -0.022)], [0.016, 0.012, 0.009, 0.0006])
  tine([low, point(775, 224, -0.031), point(782, 228, -0.029)], [0.008, 0.005, 0.0005])
  tine([shoulder, point(770, 172, -0.226), high, point(808, 135, -0.165)], [0.014, 0.011, 0.008, 0.0005])
  tine([high, point(796, 157, -0.175), point(803, 155, -0.159)], [0.007, 0.005, 0.0004])
  tine([top, point(758, 144, -0.307), point(763, 138, -0.319)], [0.008, 0.005, 0.0004])
}

export function fork(m, beast) {
  const { reach, eye } = beast
  const frame = new Matrix4()
    .makeRotationFromEuler(new Euler(-0.256, -1.657, -0.071, 'YXZ'))
    .scale(new Vector3(0.826, 0.826, 0.826))
    .setPosition(reach + 0.049, eye, 0.068)
  const local = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame).toArray()
  const dye = color(0)
  m.shapes = m.shapes.flatMap((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) coat(g)
    if (joint >= 12 && p.getY(0) < 0.03) return split(g)
    if (joint < 4 || joint > 9) return g
    g.translate(-reach, -eye, 0)
      .rotateY(-0.227)
      .rotateZ(-0.084)
      .scale(1 / 0.826, 1 / 0.826, 1 / 0.826)
    if (joint === 4) {
      g.computeBoundingBox()
      if (
        g.boundingBox.max.y > 0.35 ||
        g.boundingBox.min.y > 0.117 ||
        (g.parameters?.path?.points?.length === 3 && g.boundingBox.max.x < 0.11)
      )
        return []
    }
    const skull = joint === 4 && p.count > 1000
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      dye.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = clamp((Math.abs(z) - 0.132 + 0.78 * (y - 0.081)) / 0.551)
        p.setXYZ(i, x + 0.031 * tip, y + 0.126 * tip, z - Math.sign(z) * 0.174 * tip)
        dye
          .lerp(bark, 0.4)
          .lerp(flax, 0.76 * bell((tip - 0.352) / 0.225))
          .lerp(dark, 0.69 * ease(tip, 0.73, 1))
      } else {
        const bridge = ease(x, 0.15, 0.515)
        p.setXYZ(i, x + 0.036 * bridge, y - 0.123 * bridge, z * (0.817 - 0.211 * bridge))
        if (joint === 4) {
          const pad = bell((x - 0.467) / 0.086) * bell((y + 0.268) / 0.069)
          j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.59 * pad) * ease(Math.abs(z), 0.023, 0.115)))
        }
        if (skull || joint === 5) {
          const orbit =
            bell((x - 0.099) / 0.103) * bell((y + 0.008) / 0.059) * ease(Math.abs(z), 0.085, 0.194)
          const stripe =
            bell((z - 0.004 * Math.sin(37 * x)) / 0.027) * ease(y, -0.044, 0.081) * ease(x, -0.033, 0.039)
          const chin = ease(-y - 0.28 * x, 0.165, 0.242) * ease(x, 0.18, 0.411)
          dye
            .copy(fawn)
            .lerp(bark, 0.67 * (1 - ease(x, -0.147, 0.206)))
            .lerp(dark, 0.842 * orbit)
            .lerp(flax, Math.max(clamp(1.37 * stripe), 0.98 * chin))
          if (joint === 5) dye.lerp(dark, 0.89 * ease(y + 0.32 * x, -0.237, -0.18))
        } else if (joint === 4) {
          if (x > 0.376 && y > -0.35) dye.lerp(bark, 0.34)
          else if (x < 0.229) dye.lerp(bark, 0.77)
        }
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    g.applyMatrix4(frame)
    return g
  })
  bind(m.oval([0.417, -0.454, 0], [0.123, 0.038, 0.063], 0x522823, [0, 0, -0.621], 16), 5).applyMatrix4(
    frame
  )
  beast.reach += 0.049
  beast.ears = [-1, 1].map((d) => local(-0.096, 0.081, d * 0.132))
  beast.lids = [-1, 1].map((d) => local(0.106, -0.002, d * 0.191))
  beast.hinge = frame.clone().setPosition(...local(0.077, -0.182, 0))
  beast.rest = beast.hinge.clone().invert()
  beast.voice = ['stag', 13.7, 0.204, 21.7, 1.031, 'huff']
  beast.voiceCue = [beast.voice[3], 3.2]
  beast.voicePoint = local(0.528, -0.408, 0)
  beast.voiceJoint = 4
  rack(m, beast, local)
}

// Main peaks of the existing stag recording sampled at 20 Hz after the intake.
const cry = [
  0, 0.08, 0.25, 0.66, 0.56, 0.72, 0.61, 1, 0.88, 0.47, 0.68, 0.69, 0.42, 0.31, 0.18, 0.18, 0.17, 0.19,
  0.12, 0.13, 0.17, 0.14, 0.09, 0,
]

export function react(a, t) {
  const { b, id, phase, beast } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const elapsed = (t % period) - cue
  const s = elapsed * voice[4] * cueSpeed(id, cycle)
  const f = 20 * s - 26,
    k = Math.floor(f)
  const huff = cycle % 3 === 1
  const note = huff
    ? 0.45 * pulse(s, 0.12, 0.32, 0.424, 0.591) + pulse(s, 0.857, 1.066, 1.187, 1.532)
    : mix(cry[k] ?? 0, cry[k + 1] ?? 0, f - k)
  const lift = huff ? -0.35 * note : pulse(s, 0.59, 1.435, 1.832, 2.484)
  const step = (a.rideTime ?? t) * a.pace + phase
  const gait = (a.gaitWeight ?? 1) * Math.sin(2 * step + 0.84)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  // The rider sighs 1.45 seconds before the call. The near ear turns before
  // the whole face turns. Use the skull's own transverse axis for the jaw.
  const listen = pulse(elapsed, -1.048, -0.331, 0.533, 2.331)
  const turn = 0.173 * drift(t, id, 22, 3.761) - 0.446 * listen
  pivot(
    b[4],
    b[3],
    [reach - 0.047, eye - 0.051, 0.042],
    -0.194 * lift - 0.048 * note + 0.026 * gait,
    turn,
    0.063 * drift(t, id, 47, 2.811) + 0.085 * listen
  )
  b[5]
    .makeRotationZ(-0.012 * breath - (huff ? 0.049 : 0.189) * note - 0.048 * lift)
    .premultiply(beast.hinge)
    .multiply(beast.rest)
    .premultiply(b[4])
  const flare = 0.023 * breath + 0.083 * Math.abs(lift) + 0.119 * note
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + flare, 1 + flare)
    .setPosition(-x * flare, -y * flare, -z * flare)
    .premultiply(b[4])
  const shut = 0.941 * Math.max(blink(t, id + 33), 0.37 * note)
  for (let i = 0; i < 2; i++) {
    const d = 2 * i - 1
    const ear = pulse(elapsed, -1.246 + 0.15 * (1 - i), -0.973 + 0.19 * (1 - i), 0.49, 1.11)
    const twitch = pulse((t + phase) % (4.11 + d * 0.531), 0.113, 0.238, 0.288, 0.562)
    const scan = drift(t, id, 53 + i, 1.411)
    pivot(
      b[6 + i],
      b[4],
      beast.ears[i],
      0.092 * scan,
      d * (0.137 * scan - 0.37 * twitch - 0.452 * ear),
      d * (0.241 * twitch + 0.169 * ear)
    )
    b[8 + i]
      .makeScale(1, 1 - shut, 1)
      .setPosition(d * 0.009 * shut, beast.lids[i][1] * shut, 0)
      .premultiply(b[4])
  }
}
