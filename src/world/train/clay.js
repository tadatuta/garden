import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep
const red = color(0xa95532),
  ochre = color(0xd59057),
  liver = color(0x602e23),
  milk = color(0xffedcc),
  lip = color(0x422d2b)
const rise = 0.112,
  inset = 0.052,
  nose = 24,
  fringe = 25

function sock(x, y, z) {
  if (x > 0 || z < 0) return 0
  const edge = 0.321 + 0.061 * Math.sin(x * 16 + z * 23) + 0.013 * Math.sin(53 * x)
  return 1 - ease(y, edge - 0.04, edge)
}

// Compact, upstanding neck and a broad chest. Leave the rider's seat
// unaltered and bring the light along the shoulder into the forearm.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.43, 0.891) * ease(y, 1.411, 2.12)
    const crest = bell((x - 0.748) / 0.158) * ease(y, 1.681, 2.042)
    const throat = ease(x, 1.032, 1.235) * bell((y - 1.874) / 0.218)
    const blade = bell((x - 0.638 + 0.57 * (y - 1.286)) / 0.146) * bell((y - 1.286) / 0.362)
    const thigh = bell((x + 0.814 - 0.32 * (y - 1.206)) / 0.214) * bell((y - 1.206) / 0.371)
    const tuck = bell((x + 0.177) / 0.315) * bell((y - 0.89) / 0.19)
    const fold = bell((x + 0.477 + 0.3 * (y - 1.237)) / 0.092) * bell((y - 1.237) / 0.24)
    const side = ease(Math.abs(z), 0.047, 0.282) * ease(y, 0.584, 0.898)
    const free = Math.max(ease(Math.abs(x + 0.09), 0.487, 0.663), 1 - ease(y, 1.09, 1.334))
    p.setXYZ(
      i,
      x - inset * neck - 0.047 * crest - 0.086 * throat,
      y + rise * neck + 0.061 * crest + free * (0.056 * tuck + 0.028 * thigh),
      z * (1 - 0.133 * neck) + Math.sign(z) * side * free * (0.035 * blade + 0.028 * thigh - 0.02 * fold)
    )
    const stipple = Math.cos(36 * x + 13 * z + 2 * Math.sin(y * 15)) * Math.sin(39 * y - 18 * x)
    dye
      .fromBufferAttribute(c, i)
      .lerp(red, 0.74)
      .lerp(ochre, 0.4 * side * (blade + thigh) + 0.31 * tuck + 0.178 * crest)
      .lerp(liver, 0.706 * (1 - ease(y, 0.154, 0.677)) + 0.32 * (fold + throat))
      .lerp(milk, 0.935 * sock(x, y, z))
      .multiplyScalar(1 + 0.059 * stipple)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// The stripe starts as a broad forehead mark and slips across the
// bridge. On the near side its end curls under the outer nostril rim.
function blaze(x, y, z) {
  const line = 0.016 * Math.sin(24 * x) + 0.006 * Math.sin(48 * x) + 0.086 * ease(x, 0.363, 0.555)
  const width = 0.034 + 0.071 * bell((x - 0.192) / 0.099) + 0.025 * ease(x, 0.381, 0.553)
  const stripe =
    (1 - ease(Math.abs(z - line), width * 0.57, width)) *
    ease(y + 0.57 * x, 0.004, 0.087) *
    pulse(x, 0.075, 0.166, 0.53, 0.606)
  const r = Math.hypot((x - 0.538) / 0.082, (y + 0.267) / 0.099)
  const hook =
    pulse(r, 0.51, 0.819, 1.064, 1.389) * ease(z, 0.019, 0.099) * ease(x + 0.2 * y, 0.421, 0.487)
  return Math.max(stripe, hook)
}

function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const dye = color(0)
  g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = clamp((y - 0.089) / 0.265)
      p.setXYZ(i, x + tip * (z > 0 ? 0.138 : 0.082), y + 0.017 * tip, z * (1 - 0.108 * tip))
      dye.lerp(red, 0.286).lerp(liver, 0.82 * ease(tip, 0.56, 1))
    } else {
      const bridge = ease(x, 0.177, 0.594)
      const cheek = bell((x - 0.033) / 0.131) * bell((y + 0.14) / 0.088)
      const ridge = bell((x - 0.363) / 0.122) * ease(y + 0.54 * x, 0.03, 0.128)
      const dx = x - 0.543,
        dy = y + 0.27
      const pad = bell(dx / 0.102) * bell(dy / 0.093)
      const side = ease(Math.abs(z), 0.044, 0.097)
      p.setXYZ(
        i,
        x - 0.102 * bridge,
        y - 0.179 * bridge + 0.025 * ridge,
        z * (0.939 - 0.103 * bridge + 0.11 * pad + 0.064 * cheek)
      )
      if (joint === 4) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.53 * side * pad)))
      if (skull || joint === 5) {
        const hole = bell((dx * 0.65 - dy * 0.76) / 0.056) * bell((dx * 0.76 + dy * 0.65) / 0.033) * side
        dye
          .lerp(red, 0.612)
          .lerp(ochre, 0.375 * cheek)
          .lerp(lip, 0.836 * ease(x - 0.18 * y, 0.488, 0.693))
          .lerp(milk, 0.964 * blaze(x, y, z))
          .lerp(lip, clamp(1.49 * hole))
      } else if (joint === 4 && x > 0.442 && dye.r > 0.3) dye.lerp(milk, 0.84 * blaze(x, y, z))
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach - inset, beast.eye + rise, 0)
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 44; i++) {
    const u = i / 43,
      row = 12.812 + 4.144 * u,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.sin(27 * u),
      f = Math.sin(i * 3.74)
    const w = (i % 4 ? -1 : 1) * (0.256 - 0.092 * u + 0.017 * f)
    const length = 0.243 + 0.067 * wave + 0.029 * f
    const lock = m.curl(
      [
        [x + 0.027, y - 0.041, 0],
        [x - 0.022, y + 0.069 + 0.018 * wave, 0.21 * w],
        [x - 0.087, y + 0.036, 0.723 * w],
        [x - 0.129, y - 0.379 * length, w],
        [x - 0.095, y - 0.783 * length, 1.125 * w],
        [x - 0.16 + 0.028 * f, y - length, 1.22 * w],
      ],
      [0.013, 0.033, 0.039, 0.032, 0.018, 0.0005],
      tone(i % 6 ? 0x6c3020 : 0xb36637, 1 + 0.236 * f),
      16,
      6
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const u = i / 7,
      v = 0.018 * Math.sin(i * 4.32)
    const lock = m.curl(
      [
        [-0.091, 0.129, 0.041 * u],
        [0.014, 0.223 + v, 0.061 * u],
        [0.126, 0.196 + v, 0.062 * u - 0.049],
        [0.185, 0.134 + v, 0.052 * u - 0.102],
        [0.219 + v, 0.059 + 0.043 * u, 0.038 * u - 0.143],
      ],
      [0.017, 0.027, 0.023, 0.014, 0.0004],
      tone(i % 4 ? 0x702d1d : 0xae572b, 1 + 9 * v),
      15,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.016, 0.202))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

export function clay(m, beast) {
  coat(m.shapes[0])
  const dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint === 10 || joint >= 12) {
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        dye.fromBufferAttribute(c, i)
        if (joint === 10) {
          const drop = 1 - ease(y, 0.461, 1.491)
          p.setXYZ(i, x + 0.146 * drop, y - 0.107 * drop, z - 0.217 * drop)
          dye.lerp(red, 0.33 + 0.137 * Math.sin(z * 69 - 9 * y) + 0.183 * drop)
        } else dye.lerp(milk, sock(x, y, z) * (p.getY(0) > 0.039 ? 0.891 : 0.282))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
      if (joint === 10) g.computeVertexNormals()
    }
    return true
  })
  beast.reach -= inset
  beast.eye += rise
  mane(m, beast)
  beast.voice = ['huff', 10.4, 0.148, 21.4, 1.041]
  beast.voiceCue = [beast.voice[3], 8.05]
  beast.voicePoint = [beast.reach + 0.443, beast.eye - 0.442, 0.038]
  beast.voiceJoint = 4
}

const nod = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { beast, b, id, phase } = a
  const {
    voice,
    voiceCue: [period, cue],
    reach,
    eye,
  } = beast
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  // The quieter puff at 0.37 s precedes the longer rush at 1.12 s.
  const draw = pulse(s, -0.563, -0.182, 0.009, 0.372)
  const blow = 0.58 * pulse(s, 0.113, 0.352, 0.398, 0.677) + pulse(s, 0.798, 1.085, 1.146, 1.631)
  const listen = pulse(s, 0.943, 1.473, 2.083, 3.158)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const sway = Math.sin(2 * ((a.rideTime ?? t) * (a.pace ?? 0) + phase) - 0.57) * (a.gaitWeight ?? 1)
  if (draw || blow || listen) {
    pivot(
      nod,
      b[4],
      [reach - 0.124, eye - 0.052, 0],
      0.069 * listen,
      -0.116 * listen,
      0.046 * draw - 0.136 * blow + 0.064 * listen
    )
    nod.multiply(inverse.copy(b[4]).invert())
    for (const k of [4, 8, 9]) b[k].premultiply(nod)
  }
  const [x, y, z] = beast.voicePoint
  const flare = 0.028 * breath + 0.052 * draw + (0.14 + 0.015 * Math.sin(63 * s)) * blow
  b[nose]
    .makeScale(1 + flare, 1 + 1.47 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.47 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.079, eye - 0.163, 0], 0, 0, -0.009 * breath - 0.016 * blow)
  pivot(b[fringe], b[4], [reach, eye + 0.187, 0], 0.067 * sway, 0.085 * sway, 0.102 * blow - 0.079 * sway)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (5.1 + d * 0.54), 1.32, 1.473, 1.528, 1.874)
    const ear = drift(t, id, 38 + d, 2.251)
    const turn = d > 0 ? listen : 0.23 * listen
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.091, eye + 0.109, 0.126 * d],
      d * (0.112 * ear + 0.31 * flick + 0.18 * turn),
      d * (0.28 * ear - 0.54 * turn),
      0.252 * flick - 0.109 * draw + 0.431 * turn
    )
  }
}
