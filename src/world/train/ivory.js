import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, TAU } from '../../paint.js'
import { assign, bind, pivot, pulse, random } from '../rig.js'
import { placeParts, rings, tone } from '../sculpt.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep
const rise = 0.195
const period = 17
const cue = 4.28
const pitch = 1.115

// The mounted unicorn has a high narrow throat, a hollow just behind
// the shoulder and a wash of grey-green down the long forelegs.
function pearl(g) {
  const { position: p, color: c } = g.attributes
  const chalk = color(0xfbf5de),
    olive = color(0x646855),
    shade = color(0x8f8267)
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.01, 0.29) * ease(y, 0.39, 0.75)
    const neck = ease(x, 0.36, 0.85) * ease(y, 1.31, 2.13)
    const hollow = bell((x + 0.366 + 0.16 * (y - 1.23)) / 0.122) * bell((y - 1.22) / 0.25)
    const shoulder = bell((x - 0.561 + 0.45 * (y - 1.37)) / 0.128) * bell((y - 1.31) / 0.337)
    const thigh = bell((x + 0.738 - 0.25 * (y - 1.35)) / 0.164) * bell((y - 1.18) / 0.34)
    const tuck = bell((x + 0.18) / 0.348) * bell((y - 0.944) / 0.243) * ease(y, 0.39, 0.75)
    const ribs =
      bell((x - 0.013) / 0.31) * bell((y - 1.29) / 0.221) * Math.sin(x * 34 + 9 * y * (y - 2.11))
    const tendon = bell((x - 0.943 - 0.29 * (y - 1.75)) / 0.056) * neck
    // Smooth the turn from the withers to the nape, clear of both seats.
    const crest = bell((x - 0.434) / 0.132) * ease(y, 1.58, 1.776)
    const throat = ease(x, 0.864, 1.186) * bell((y - 1.919) / 0.232)
    p.setXYZ(
      i,
      x + neck * (0.31 * (0.985 - x) - 0.058) - 0.067 * throat - 1.24 * crest * (y - 1.799),
      y + rise * neck + 0.074 * tuck + crest * (0.033 - 0.72 * (y - 1.799)),
      z * (1 - 0.268 * neck) +
        Math.sign(z) *
          side *
          (0.014 * shoulder + 0.009 * thigh - 0.024 * hollow + 0.004 * ribs + 0.013 * tendon)
    )
    const shadow = 1 - ease(y, 0.267, 1.177)
    const marks = Math.sin(38 * y + 7 * z + 3 * Math.cos(8 * x)) * Math.cos(25 * x - 6 * y)
    tint
      .fromBufferAttribute(c, i)
      .lerp(chalk, 0.64)
      .lerp(olive, 0.72 * shadow + 0.18 * tuck)
      .lerp(shade, 0.36 * hollow + 0.22 * neck * ease(1 - x, -0.05, 0.25))
      .multiplyScalar(
        0.98 + 0.035 * marks + side * (0.068 * shoulder + 0.078 * thigh + 0.042 * ribs + 0.099 * tendon)
      )
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// A thread of amber follows one spiral into the point. Keep most of
// the shaft pale and almost straight as it crosses the line of riders.
function lance(m) {
  const n = m.world.cpu ? 11 : 16
  const rows = m.world.cpu ? 109 : 157
  const flute = (t, a) => (0.5 + 0.5 * Math.cos(a + TAU * t * (8.1 + 2.25 * t))) ** 4
  const dark = color(0x8f7443)
  rings(
    m,
    rows,
    n,
    (j, a) => {
      const t = j / (rows - 1)
      const r =
        (0.0008 + 0.039 * (1 - t) ** 0.68) * (1 - 0.174 * flute(t, a) + 0.28 * bell((t - 0.041) / 0.021))
      return [
        0.058 + 0.798 * t + 0.858 * r * Math.sin(a),
        0.092 + 1.348 * t - 0.51 * r * Math.sin(a),
        r * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n) / (rows - 1)
      return color(0xfffae4).lerp(
        dark,
        0.59 * flute(t, (TAU * (i % n)) / n) + 0.26 * bell(t / 0.09) + 0.11 * t
      )
    }
  )
}

// Comb a short wave along the nape, clear of the forward rider's knees.
// Each lock inherits its root's weights.
function crest(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  for (let i = 0; i < 36; i++) {
    const d = i % 2 ? -1 : 1,
      t = i / 36
    const row = 13.25 + 3.8 * t
    const k = 24 * Math.floor(row),
      root = 24 * Math.round(row)
    const x = MathUtils.lerp(p.getX(k), p.getX(k + 24), row % 1)
    const y = MathUtils.lerp(p.getY(k), p.getY(k + 24), row % 1)
    const w = d * (0.204 - 0.087 * t)
    const l = 0.14 + 0.041 * Math.cos(3.61 * i)
    const wave = 0.019 * Math.sin(0.68 * i)
    const hair = m.curl(
      [
        [x + 0.035, y - 0.031, 0],
        [x - 0.008, y + 0.009, 0.24 * w],
        [x - 0.028 + wave, y - 0.024, 0.62 * w],
        [x - 0.049 + wave, y - l * 0.71, w],
        [x - 0.073 + wave, y - l * 1.23, w * 1.03],
      ],
      [0.017, 0.032, 0.027, 0.019, 0.0007],
      tone(i % 5 ? 0xded1b2 : 0xf9f0cf, 0.96 + 0.08 * Math.sin(19 * i)),
      15,
      6
    )
    bind(hair, j.getX(root), j.getY(root), j.getZ(root) / 255)
  }
}

// Small tuft springing from the underside of the jaw. The pale outer
// hairs turn back into a single hooked tip below the lip.
function beard(m) {
  for (let i = -5; i <= 5; i++) {
    const t = i / 5
    const g = m.curl(
      [
        [0.314 + 0.016 * Math.sin(i), -0.265, 0.047 * t],
        [0.347, -0.33, 0.036 * t],
        [0.35 + 0.008 * Math.sin(4 * i), -0.405, 0.025 * t],
        [0.361, -0.453, 0.017 * t],
        [0.402 + 0.022 * Math.sin(5 * i), -0.501 + 0.03 * t * t, 0.016 * t],
      ],
      [0.011, 0.017, 0.011, 0.005, 0.0003],
      tone(0xf7eccd, 0.91 + 0.129 * Math.sin(i * 2.8)),
      16,
      5
    )
    bind(g, 5)
  }
}

export function ivorySteed(m, beast) {
  pearl(m.shapes[0])
  const { eye, reach } = beast
  const chalk = color(0xeee8cc),
    cream = color(0xfff5d6),
    shade = color(0x8a795e),
    tip = color(0x3d3426)
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, joints: j, color: c } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint === 10) {
      for (let i = 0; i < p.count; i++) {
        const v = ease(p.getY(i), 0.398, 1.54)
        tint
          .fromBufferAttribute(c, i)
          .lerp(shade, 0.55)
          .lerp(chalk, 0.31 + 0.36 * v)
          .multiplyScalar(0.929 + 0.096 * Math.cos(5 * p.getY(i) + 57 * p.getZ(i)))
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
      return true
    }
    if (joint < 4 || joint > 9) return true
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > eye + 0.5) return false
    }
    const ear = joint === 6 || joint === 7
    const socket = joint === 8 || joint === 9
    const skull = joint === 4 && p.count > 1000
    // Work in the local frame used by muzzle() so the eyelids, lashes
    // and whiskers get exactly the same taper as the face beneath them.
    g.translate(-reach, -eye, 0).rotateY(0.086)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      tint.fromBufferAttribute(c, i)
      if (ear) {
        const f = clamp((y - 0.081) / 0.268)
        p.setXYZ(
          i,
          0.826 * x + 0.076 * f,
          0.069 + 1.89 * (y - 0.081),
          0.75 * z - 0.028 * f * Math.sign(z)
        )
        tint.lerp(shade, 0.41).lerp(tip, 0.86 * ease(f, 0.63, 1))
      } else {
        const bridge = ease(x, 0.202, 0.609)
        const gaze = socket ? 1 : 0
        p.setXYZ(
          i,
          0.874 * x,
          (0.79 + 0.09 * gaze) * y - 0.185 * (y + 0.32) * bridge,
          (0.739 - 0.162 * bridge) * z
        )
        if (joint === 4 && !skull && x < 0.19 && tint.r > 0.44) tint.lerp(chalk, 0.49)
        if (skull || joint === 5) {
          const orbit = bell((x - 0.112) / 0.096) * bell(y / 0.058)
          const dapple = Math.sin(118 * y + 31 * x + Math.sin(z * 41)) * Math.cos(75 * z - 28 * x)
          const lip = bell((y + 0.395) / 0.02) * bridge
          const nostril = bell((x - 0.546) / 0.042) * bell((y + 0.271) / 0.038)
          tint
            .lerp(chalk, (0.59 + 0.16 * bridge) * (1 - nostril))
            .lerp(shade, 0.27 * orbit + 0.37 * lip)
            .lerp(cream, 0.39 * bell(z / 0.053) * ease(y + x * 0.53, -0.064, 0.071))
            .multiplyScalar(0.965 + bridge * 0.081 * dapple - 0.39 * nostril)
        }
      }
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.computeVertexNormals()
    g.rotateY(-0.086).translate(reach, eye + rise, 0)
    return true
  })
  beast.eye += rise
  const start = m.shapes.length
  lance(m)
  beard(m)
  placeParts(m, start, [reach, beast.eye, 0], [0, -0.086, 0])
  assign(m, start, 4)
  crest(m)
  beast.voice = ['whinny', 13.5, 0.195, period, pitch, 'huff']
  beast.voiceJoint = 4
  beast.voiceCue = [period, cue]
  beast.voicePoint = [reach + 0.534, beast.eye - 0.293, 0.046]
}

export function react(a, t) {
  const {
    b,
    beast: { reach, eye },
    id,
    phase,
  } = a
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * pitch * cueSpeed(id, cycle)
  const f = s * 20,
    k = Math.floor(f),
    envelope = cuts.whinny[2]
  const note = cycle % 3 === 1 ? 0 : MathUtils.lerp(envelope[k] ?? 0, envelope[k + 1] ?? 0, f - k)
  const breath = Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  pivot(b[5], b[4], [reach + 0.071, eye - 0.141, 0], 0, 0, -0.104 * note - 0.007 * (1 + breath))
  for (const d of [-1, 1]) {
    const listen = pulse(s + 0.09 * d, -0.74, -0.26, 0.99, 2.35)
    const flick = pulse((t + phase + d * 0.27) % (4.19 + d * 0.69), 0.11, 0.222, 0.29, 0.654)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.083, eye + 0.079, 0.094 * d],
      d * (0.054 * breath + 0.246 * flick),
      d * (0.28 * flick - 0.16 * listen),
      0.153 * flick - 0.082 * listen + 0.022 * d
    )
  }
}
