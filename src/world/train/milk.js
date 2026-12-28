import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const milkWhite = color(0xe4e6dc),
  light = color(0xfffae8),
  blue = color(0x758993),
  ash = color(0x494e4c),
  rose = color(0xd3aa8a),
  flax = color(0xb69269)
const rise = 0.154,
  draw = 0.049,
  bend = 0.128
const nostril = 24,
  forelock = 25

// The pale rump receives the light. A band of cool half-tone runs from
// the underside of the breast beneath the riders and down the far leg.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.039, 0.267)
    const hip = bell((x + 0.786 - 0.26 * (y - 1.25)) / 0.218) * bell((y - 1.25) / 0.36)
    const stifle = bell((x + 0.58 + 0.42 * (y - 0.97)) / 0.136) * bell((y - 0.96) / 0.205)
    const blade = bell((x - 0.68 + 0.39 * (y - 1.34)) / 0.149) * bell((y - 1.32) / 0.324)
    const rib = bell((x - 0.36 + 0.28 * (y - 1.22)) / 0.101) * bell((y - 1.17) / 0.233)
    const belly = bell((y - 0.889) / 0.237) * bell((x - 0.093) / 0.673)
    const neck = ease(x, 0.43, 0.832) * ease(y, 1.55, 2.153)
    const throat = bell((y - 1.96) / 0.19) * ease(x, 1.007, 1.24)
    const tendon = bell((x - 0.912 - 0.35 * (y - 1.91)) / 0.067) * bell((y - 1.89) / 0.282)
    // Leave the whole bearing surface, including the passenger's seat.
    const free = 1 - ease(y, 1.11, 1.287)
    const relief =
      free * (0.028 * hip + 0.016 * blade - 0.014 * rib - 0.012 * stifle) + 0.014 * tendon * neck
    p.setXYZ(
      i,
      x - draw * neck - 0.072 * throat,
      y + rise * neck + 0.044 * belly * free,
      z * (1 - 0.171 * neck) + Math.sign(z) * side * relief + bend * neck
    )
    const leg = 1 - ease(y, 0.666, 1.071)
    const grain = Math.cos(38 * x + 7 * z + 1.32 * Math.sin(19 * y)) * Math.sin(25 * y - 15 * x)
    dye
      .copy(milkWhite)
      .lerp(light, 0.56 * hip + 0.37 * blade + 0.3 * tendon)
      .lerp(
        blue,
        clamp(
          0.52 * belly +
            0.39 * throat +
            0.23 * rib +
            0.14 * stifle +
            0.21 * neck +
            leg * (z < 0 ? 0.52 : 0.086)
        )
      )
      .multiplyScalar(1 + 0.023 * grain - 0.052 * side * neck)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Work in the skull's axes before lowering the nose and turning it out.
// The near eye and the ridge of its socket sit in the blue plane of the cheek.
function face(g, joint, reach, eye, frame) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const dye = color(0)
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = clamp((y - 0.081) / 0.268)
      const axis = 0.132 + 0.092 * tip
      const rim = (Math.abs(z) - axis) * (0.746 - 0.146 * tip)
      p.setXYZ(
        i,
        x + 0.046 * tip + 0.018 * Math.sin(tip * Math.PI),
        y + 0.024 * tip,
        Math.sign(z) * (0.114 + 0.076 * tip + rim)
      )
      dye.lerp(dye.b < 0.56 ? blue : light, 0.79).lerp(light, 0.9 * ease(tip, 0.56, 1))
    } else {
      const bridge = ease(x, 0.167, 0.583)
      const cheek = bell((x - 0.014) / 0.129) * bell((y + 0.121) / 0.104)
      const hollow = bell((x - 0.259) / 0.104) * bell((y + 0.126) / 0.047)
      const mask = ease(Math.abs(z), 0.034, 0.097)
      const dx = x - 0.543,
        dy = y + 0.27
      const pad = bell(dx / 0.091) * bell(dy / 0.083) * mask
      p.setXYZ(
        i,
        x - 0.044 * bridge,
        y - 0.011 * hollow,
        z * (0.841 - 0.137 * bridge + 0.066 * pad + 0.053 * cheek - 0.041 * hollow)
      )
      if (joint === 4) j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.65 * pad)))
      if (skull || joint === 5) {
        const cavity = bell((0.65 * dx - 0.76 * dy) / 0.056) * bell((0.76 * dx + 0.65 * dy) / 0.034)
        const orbit = bell((x - 0.104) / 0.103) * bell(y / 0.071)
        const stripe = bell((z + 0.007 * Math.sin(26 * x)) / 0.069) * ease(y + x * 0.54, -0.049, 0.074)
        const lip = ease(x, 0.472, 0.613) * ease(-y, 0.315, 0.417)
        dye
          .copy(milkWhite)
          .lerp(blue, clamp(0.36 * cheek + 0.28 * hollow + 0.65 * orbit + (joint === 5 ? 0.29 : 0.064)))
          .lerp(light, 0.87 * stripe + 0.38 * bridge * (1 - mask))
          .lerp(rose, 0.36 * pad + 0.25 * lip)
          .lerp(ash, clamp(1.48 * cavity) * mask)
      } else if (joint === 4 && x < 0.25) {
        dye.lerp(y > 0.045 ? milkWhite : blue, 0.78)
      } else if (joint === 4 && pad > 0.08 && dye.r > 0.35) dye.lerp(rose, 0.49)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.applyMatrix4(frame)
}

function mane(m, frame) {
  const { position: p, joints: j } = m.shapes[0].attributes
  // Sample the turned crest, interpolating the weight of the upper neck
  // even across the row where the two joint indices exchange places.
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 48; i++) {
    const u = i / 47,
      row = 12.92 + 4.05 * u,
      k = Math.floor(row) * 24
    const at = (axis) => mix(p.getComponent(k, axis), p.getComponent(k + 24, axis), row % 1)
    const x = at(0),
      y = at(1),
      z = at(2)
    const d = i % 4 ? 1 : -1,
      w = d * (0.285 - 0.139 * u)
    const f = 0.024 * Math.sin(i * 3.63)
    const length = 0.19 + 0.22 * u + 0.034 * Math.sin(16 * u) + f
    const strand = m.curl(
      [
        [x + 0.034, y - 0.039, z],
        [x - 0.011, y + 0.042 + f * 0.37, z + 0.28 * w],
        [x - 0.048, y + 0.012, z + 0.702 * w],
        [x - 0.077 + f, y - 0.26 * length, z + 0.935 * w],
        [x - 0.084 + f, y - 0.603 * length, z + 1.099 * w - 0.029 * u],
        [x - 0.12 + f, y - length, z + 1.204 * w - 0.049 * u],
      ],
      [0.018, 0.033, 0.032, 0.024, 0.014, 0.0005],
      (_, h) =>
        light
          .clone()
          .lerp(i % 7 ? milkWhite : flax, 0.18 + 0.49 * ease(y - h, 0.026, 0.332))
          .multiplyScalar(1 + 0.073 * Math.cos(3.12 * i)),
      17,
      6
    )
    bind(strand, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  for (let i = -7; i <= 7; i++) {
    const z = i * 0.009,
      f = 0.017 * Math.cos(i * 3.74)
    const lock = m.curl(
      [
        [-0.147, 0.093, z],
        [-0.062, 0.184 + f, z],
        [0.056, 0.197 + f, z + 0.01],
        [0.132, 0.155 + f, z + 0.019],
        [0.203, 0.079, z + 0.024],
        [0.243 + f, 0.031 + z * 0.41, z - 0.001],
      ],
      [0.016, 0.022, 0.023, 0.019, 0.011, 0.0005],
      i % 4 ? 0xf6f1d9 : 0xc1c9be,
      15,
      5
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.035, 0.218))
    lock.applyMatrix4(frame)
  }
}

// The taper hangs close to the hock. The last few locks turn to ochre.
function tail(m) {
  for (let i = 0; i < 29; i++) {
    const z = 0.084 * Math.sin(i * 2.4),
      w = 0.058 * Math.cos(i * 2.4),
      f = 0.054 * Math.sin(i * 3.87)
    const lock = m.curl(
      [
        [-0.92, 1.516, 0.47 * z],
        [-1.084, 1.489 + w, z],
        [-1.167 + w, 1.328, z],
        [-1.184 + w, 1.089, z * 1.135],
        [-1.244 + w, 0.848, z + 0.039],
        [-1.292 + w, 0.711 + f, z + 0.064],
        [-1.301 + w * 0.67, 0.533 + f, z * 0.66 + 0.085],
      ],
      [0.027, 0.039, 0.043, 0.037, 0.029, 0.017, 0.0005],
      (_, y) =>
        flax
          .clone()
          .lerp(i % 5 ? milkWhite : light, ease(y + f, 0.554, 1.122))
          .multiplyScalar(0.961 + 0.112 * Math.cos(i * 4.63)),
      22,
      6
    )
    bind(lock, 10, 11, (_, y) => 1 - ease(y, 0.819, 1.362))
  }
}

export function milk(m, beast) {
  const { reach, eye } = beast
  coat(m.shapes[0])
  beast.reach -= draw
  beast.eye += rise
  const frame = new Matrix4()
    .makeRotationY(-0.949)
    .multiply(new Matrix4().makeRotationZ(-0.531))
    .setPosition(beast.reach, beast.eye, bend + 0.049)
  beast.faceFrame = frame
  beast.faceInverse = frame.clone().invert()
  const dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 4 && joint <= 9) face(g, joint, reach, eye, frame)
    if (joint >= 12) {
      const hoof = p.count === 120
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        const streak = Math.cos(119 * x + 52 * z + 33 * y)
        if (hoof) dye.copy(ash).lerp(milkWhite, 0.126 + 4.12 * y + 0.059 * streak)
        else dye.copy(milkWhite).lerp(blue, (z < 0 ? 0.49 : 0.14) + 0.077 * streak)
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    return true
  })
  mane(m, frame)
  tail(m)
  beast.voiceCue = [22.4, 8.41]
  beast.voice = ['huff', 10.8, 0.153, beast.voiceCue[0], 1.077, 'whinny']
  beast.voiceJoint = 4
  beast.voicePoint = new Vector3(0.5, -0.27, 0).applyMatrix4(frame).toArray()
}

const head = new Matrix4()
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    faceFrame,
    faceInverse,
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period),
    dt = (t % period) - cue
  const s = dt * voice[4] * cueSpeed(id, cycle)
  const neigh = cycle % 3 === 1
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const note = neigh ? mix(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  const puff = neigh
    ? 0
    : 0.49 * pulse(s, 0.092, 0.327, 0.414, 0.638) + pulse(s, 0.826, 1.052, 1.159, 1.454)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const lift = neigh ? pulse(s, -0.244, 0.339, 0.918, 2.195) : 0
  const listen = pulse(dt, -2.19, -1.41, -0.622, 0.331)
  const drawBreath = pulse(s, -0.569, -0.182, -0.032, 0.281)
  // Turn back to the riders, then let the chin drop with the exhalation.
  // Keep the jaw hinge, blink plane and nostrils in the tilted head frame.
  pivot(
    head,
    b[4],
    [beast.reach - 0.096, beast.eye - 0.031, bend],
    0.086 * puff - 0.137 * lift,
    -0.36 * listen,
    0.069 * listen + 0.085 * lift - 0.058 * puff
  )
  b[4].copy(head)
  head.multiply(faceFrame)
  pivot(b[5], head, [0.079, -0.161, 0], 0, 0, -0.153 * note - 0.022 * puff - 0.007 * breath)
  const flare = 0.025 * breath + 0.066 * drawBreath + 0.141 * puff + 0.098 * note
  b[nostril]
    .makeScale(1 + flare, 1 + 1.44 * flare, 1 + 0.58 * flare)
    .setPosition(-0.5 * flare, 0.27 * 1.44 * flare, 0)
    .premultiply(head)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const sway = Math.sin(2 * step - 0.81) * (a.gaitWeight ?? 1)
  pivot(b[forelock], head, [0.051, 0.185, 0], 0.086 * sway, 0.126 * listen, 0.087 * sway + 0.133 * lift)
  const shut = Math.max(blink(t, id + 33), 0.46 * puff)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.827 + 0.56 * d), 0.96, 1.103, 1.205, 1.44)
    const turn = pulse(dt + 0.19 * d, -2.46, -2.05, -0.754, -0.19)
    const tilt = drift(t, id, 33 + d, 2.318)
    pivot(
      b[d < 0 ? 6 : 7],
      head,
      [-0.098, 0.103, 0.115 * d],
      d * (0.231 * flick + 0.103 * tilt + 0.161 * turn),
      d * (0.228 * tilt - 0.74 * turn),
      0.343 * turn + 0.229 * flick - 0.141 * lift
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.94 * shut, 1)
      .setPosition(-0.008 * listen, 0.003 * shut, -0.009 * d * shut)
      .premultiply(head)
  }
  for (const i of [5, 6, 7, 8, 9, nostril, forelock]) b[i].multiply(faceInverse)
}
