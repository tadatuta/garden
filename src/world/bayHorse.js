import { cueSpeed } from './events.js'
import { Vector3, MathUtils } from 'three'
import { clamp, color } from '../paint.js'
import { clearHead, plantHoof } from './footing.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'
import { alert, animalMotion } from './wildlife.js'
import { calls } from './calls.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep

// A high croup and a much lighter, tucked flank. Follow the oblique
// muscle of the shoulder with the light edge of the brush.
function chestnut(g) {
  const { position: p, color: c, joints: j } = g.attributes
  const amber = color(0xa27a42),
    umber = color(0x51391f),
    straw = color(0xd9bd7b)
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.025, 0.29)
    const shoulder = bell((x - 0.57 + 0.47 * (y - 1.33)) / 0.108) * bell((y - 1.32) / 0.315)
    const hip = bell((x + 0.82 - 0.27 * (y - 1.42)) / 0.232) * bell((y - 1.39) / 0.31)
    const flank = bell((x + 0.396 + 0.17 * (y - 1.25)) / 0.135) * bell((y - 1.22) / 0.274)
    const neck = ease(y, 1.49, 2.08) * ease(x, 0.315, 0.686)
    const crest = bell((x - 0.57 - 0.63 * (y - 1.62)) / 0.165) * ease(y, 1.51, 1.91)
    const throat = neck * ease(x, 0.74, 1.09) * (1 - crest)
    const belly = bell((x + 0.179) / 0.381) * bell((y - 0.935) / 0.247)
    // Ease the short return of the crest above the shoulder into one arc.
    const withers = bell((x - 0.42) / 0.145) * ease(y, 1.73, 1.869)
    p.setX(i, x - 0.121 * withers)
    p.setY(i, y + 0.067 * belly + 0.04 * hip)
    p.setZ(
      i,
      z * (1 - 0.136 * neck - 0.067 * throat) +
        Math.sign(z) * side * (0.022 * hip - 0.027 * flank + 0.013 * shoulder)
    )
    const stroke = Math.sin(43 * x - 32 * y + Math.sin(16 * z)) * Math.cos(24 * x + 17 * y + 4 * z)
    dye
      .fromBufferAttribute(c, i)
      .lerp(amber, 0.43)
      .lerp(umber, 0.81 * (1 - ease(y, 0.27, 0.89)) + 0.18 * flank + 0.16 * throat)
      .lerp(straw, 0.14 * belly + 0.115 * shoulder + 0.126 * hip + 0.24 * crest)
      .multiplyScalar(0.93 + 0.056 * stroke + 0.075 * side - 0.073 * flank)
    c.setXYZ(i, dye.r, dye.g, dye.b)
    // Keep the brisket against the ribcage when the poll goes down.
    if (j.getX(i) <= 3 && j.getY(i) <= 3 && x > 0) {
      const rise = ease(y, 1.27, 1.71)
      const along = p.getX(i) + (0.27 + 0.44 * rise) * (y - 1.5)
      const middle = 1.235 - 0.26 * rise
      if (along > middle) j.setXYZ(i, 2, 3, Math.round(255 * ease(along, middle, 1.446)))
      else j.setXYZ(i, 1, 2, Math.round(255 * ease(along, 0.438, middle)))
    }
  }
  g.computeVertexNormals()
}

// The flaxen forelock and short mane lie almost entirely on the side
// facing the pool. Pick up each lock's weights at its root on the neck.
function mane(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  for (let i = 0; i < 48; i++) {
    const u = i / 48,
      row = 11.8 + 5 * u,
      d = i % 4 ? -1 : 1
    const k = Math.floor(row) * 24,
      f = row % 1,
      root = Math.round(row) * 24
    const x = p.getX(k) * (1 - f) + p.getX(k + 24) * f
    const y = p.getY(k) * (1 - f) + p.getY(k + 24) * f
    const w = 0.344 - 0.154 * u
    const length = (0.135 + 0.044 * Math.sin(5 * i)) * (d < 0 ? 1 : 0.71)
    const lock = m.curl(
      [
        [x + 0.033, y - 0.054, 0],
        [x - 0.009, y + 0.033 + 0.012 * Math.cos(i), d * w * 0.38],
        [x - 0.065, y + 0.012, d * w * 0.78],
        [x - length * 0.17, y - 0.07, d * w],
        [x + length * 0.33, y - length, d * w * 1.03],
        [x + length * 0.57, y - length * 1.29, d * w * 1.06],
      ],
      [0.024, 0.031, 0.029, 0.021, 0.011, 0.0005],
      (a, b) =>
        color(0xe5d39a)
          .lerp(color(0x8d662e), clamp(0.2 + (y - b) * 2.67))
          .multiplyScalar(0.938 + 0.126 * Math.sin(i * 4.39)),
      17,
      6
    )
    bind(lock, j.getX(root), j.getY(root), j.getZ(root) / 255)
  }
}

function portrait(m, beast) {
  const flax = color(0xdcca8e),
    cream = color(0xede2be),
    ochre = color(0x8d6635)
  const tint = color(0)
  chestnut(m.shapes[0])
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const a = j.getX(0),
      b = j.getY(0)
    const crest = a === 2 && b === 4
    const tail = a === 10
    const skull = a === 4 && p.count > 1000
    if (crest) {
      g.computeBoundingBox()
      if (g.boundingBox.max.x < beast.reach + 0.12) return false
      bind(g, 4)
    }
    if (!crest && !tail && !skull && a !== 5) return true
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - beast.reach,
        y = p.getY(i) - beast.eye,
        z = p.getZ(i)
      tint.fromBufferAttribute(c, i)
      if (crest || tail) {
        const light = tail ? 0.5 + 0.26 * ease(p.getY(i), 0.39, 1.54) : 0.805
        tint.lerp(flax, light).multiplyScalar(0.94 + 0.133 * Math.sin(58 * z + 4 * y + Math.sin(13 * x)))
      } else {
        // A narrow interruption in the ochre bridge broadens at the lip.
        const mid = z - 0.078 * x - 0.006 * Math.sin(27 * x)
        const blaze =
          bell(mid / (0.022 + 0.025 * bell((x - 0.29) / 0.16))) * ease(y + 0.56 * x, -0.048, 0.063)
        const lip = ease(x - 0.34 * y, 0.688, 0.765)
        tint
          .lerp(ochre, 0.44 * (1 - ease(x, 0.301, 0.51)))
          .lerp(cream, Math.max(0.54 * blaze, 0.91 * lip))
      }
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
    return true
  })
  mane(m)
}

export function bayHorse(m, beast) {
  portrait(m, beast)
  const period = 15,
    call = 8.22,
    pitch = 1.065
  beast.voice = ['whinny', 13, 0.19, 13, pitch, 'huff']
  beast.voiceJoint = 4
  beast.voiceCue = [period, call]
  const { reach, eye: y, h } = beast
  const lip = new Vector3()
  beast.lip = [reach + 0.649, y - 0.35, 0.056]
  beast.sip = 0
  return (a, t, eye) => {
    beast.sip = 0
    if (a.stride || a.pace) return animalMotion(a, t, eye)
    const { id, b, phase } = a
    const u = t % period
    const listen = pulse(u, 6.94, 7.71, 9.48, 11.27)
    // Match the pitched call in acoustics.js. Every third cue is a
    // closed-mouth exhalation. Interpolate the recorded 20 Hz envelope.
    const cycle = Math.floor(t / period)
    const sample = (u - call) * pitch * cueSpeed(id, cycle) * 20
    const k = Math.floor(sample),
      envelope = calls.whinny.samples
    const note = cycle % 3 === 1 ? 0 : MathUtils.lerp(envelope[k] ?? 0, envelope[k + 1] ?? 0, sample - k)
    const breath = Math.sin(1.67 * t + phase)
    const gaze = alert(a, t, eye)
    const bow = pulse((t + 2.64) % period, 0.22, 2.47, 7.28, 9.54)
    const drink = bow * (1 - 0.64 * Math.abs(gaze))
    const turn =
      clamp(-0.215 + 0.11 * drift(t, id, 7, 3.16) + 0.15 * listen + 0.52 * gaze, -0.51, -0.066) *
        (1 - drink) -
      0.17 * drink
    const gulp = (0.5 + 0.5 * Math.cos(t * 5.17 + 0.31 * Math.sin(t * 2))) ** 3 * ease(drink, 0.98, 1)
    const tilt = 0.067 * drift(t, id, 5, 2.85) * (1 - drink)
    pivot(b[1], b[0], [0, h, 0], 0.011 * breath, 0, -0.071 * drink, 0, 0.011 * breath)
    pivot(b[2], b[1], [0.81, 1.35, 0], 0, 0.64 * turn, -1.247 * drink + tilt)
    pivot(b[3], b[2], [0.91, 1.75, 0], 0, 0.216 * turn, -0.423 * drink + 0.026 * breath)
    pivot(
      b[4],
      b[3],
      [reach - 0.126, y - 0.049, 0],
      0.036 * breath,
      0.31 * turn,
      0.77 * drink - 0.139 * (1 - drink) + 0.086 * listen + 0.021 * gulp + 0.049 * note
    )
    lip.fromArray(beast.lip).applyMatrix4(b[4])
    const depth = -a.o.position.y / a.o.scale.y
    const dy = (depth - lip.y - 0.01 * gulp) * drink ** 4
    b[2].elements[13] += dy * 0.37
    b[3].elements[13] += dy
    b[4].elements[13] += dy
    pivot(b[5], b[4], [reach + 0.087, y - 0.172, 0], 0, 0, -0.032 * gulp - 0.119 * note)
    const shut = blink(t, id + 33)
    for (const d of [-1, 1]) {
      const flick = pulse((t + phase + 0.24 * d) % (4.1 + 0.58 * d), 0.02, 0.124, 0.197, 0.517)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [reach - 0.095, y + 0.094, d * 0.125],
        d * (0.15 * drink + 0.314 * flick),
        0.29 * listen * d,
        0.25 * flick - 0.26 * listen
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - 0.94 * shut, 1)
        .setPosition(0.006 * turn, y * 0.94 * shut, -d * 0.011 * shut)
        .premultiply(b[4])
    }
    const swish = pulse(u, 5.14, 5.91, 6.26, 7.79) * Math.sin(4.2 * t)
    pivot(b[10], b[1], [-0.947, h + 0.23, 0], 0, 0.264 * swish, 0.091 + 0.039 * breath)
    pivot(b[11], b[10], [-1.284, h - 0.103, 0], 0.38 * swish, 0.36 * swish, 0.057 * Math.sin(t * 2.06))
    clearHead(a)
    if (gulp && Math.abs(lip.fromArray(beast.lip).applyMatrix4(b[4]).y - depth) < 0.019) beast.sip = gulp
    for (const foot of beast.feet) {
      const { i, x, z } = foot
      pivot(b[i], b[1], [x, h * 0.96, z], 0, 0, 0.054 * drink)
      b[i + 1].identity()
      plantHoof(a, foot, 0, 0)
    }
  }
}
