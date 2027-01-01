import { cueSpeed } from '../events.js'
import { MathUtils, Vector3 } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// The two folded legs form very different silhouettes. Keep the outlines
// in the same coordinates as the bird, adding depth across the bill.
const unit = 0.00162
const at = (x, y, z = 0) => [(990 - x) * unit, (1230 - y) * unit, z * unit]
const size = (...r) => r.map((v) => v * unit)
const grip = at(606, 535)
const smooth = MathUtils.smoothstep
const soot = color(0x10100e)
const moss = color(0x434736)
const pearl = color(0xa6a68a)

function skin(x, y, z, i) {
  const blot = Math.sin(176 * x + 92 * y) + Math.cos(114 * y - 141 * z) + Math.sin(183 * z + 57 * x)
  return soot.clone().lerp(moss, 0.06 + 0.33 * smooth(blot, -0.61, 1.58) + 0.07 * random(i, 9))
}

function body(m) {
  // The broad snout lies between the teeth. The back rises clear of
  // the last one and the belly rounds out below the lower mandible.
  const profile = [
    [661, 548, 549, 1],
    [655, 541, 552, 15],
    [646, 536, 552, 26],
    [638, 533, 555, 31],
    [630, 531, 561, 35],
    [619, 527, 566, 39],
    [606, 520, 572, 44],
    [596, 514, 576, 45],
    [587, 514, 579, 46],
    [580, 506, 579, 45],
    [574, 497, 578, 44],
    [568, 487, 577, 42],
    [561, 490, 573, 38],
    [551, 497, 561, 33],
    [543, 503, 549, 26],
    [538, 511, 537, 16],
    [537, 523, 524, 0.5],
  ]
  const n = m.world.cpu ? 16 : 28
  const trunk = rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [x, top, bottom, w] = profile[j]
      return at(x, mix(top, bottom, 0.5 - 0.5 * Math.cos(a)), w * Math.sin(a))
    },
    (x, y, z, i) => {
      const flank = Math.cos((TAU * i) / n)
      const stripe = pulse(flank, 0.21, 0.43, 0.48, 0.67) * smooth(x, 0.59, 0.664)
      return skin(x, y, z, i).lerp(pearl, stripe * 0.16 + 0.15 * smooth(-flank, 0.65, 1))
    }
  )
  bind(trunk, 20, 21, (x, y) => pulse(x, 0.554, 0.583, 0.615, 0.667) * smooth(-y, -1.115, -1.079))

  for (const d of [-1, 1]) {
    const p = (x, y, z) => at(x, y, z * d)
    const start = m.shapes.length
    m.curl(
      [p(660, 549, 1), p(653, 549, 18), p(643, 550, 27), p(630, 553, 32), p(617, 553, 39)],
      size(0.4, 1.2, 1.1, 0.8, 0.2),
      0x524f3b,
      12,
      5
    )
    m.oval(p(648, 540, 19), size(2.4, 1.2, 1.7), 0x0b0a08, [0, -0.33 * d], 8)
    m.oval(p(630, 542, 33), size(9, 8, 6), skin, [], 14)
    assign(m, start, 20)
    const eye = m.shapes.length
    const tilt = [0, -0.24 * d]
    m.oval(p(631, 542, 37), size(6.6, 6, 3.4), 0x50482d, tilt, 14)
    m.oval(p(632, 542, 39), size(5.7, 2.7, 1.8), 0x090a08, tilt, 12)
    m.oval(p(634, 540, 40), size(0.85, 0.8, 0.6), 0xc1b18a, [], 8)
    assign(m, eye, 31)

    // Short forearms tucked beside the throat, four free fingers each.
    const arm = m.shapes.length
    m.curl(
      [p(607, 546, 38), p(597, 552, 46), p(591, 563, 45), p(604, 567, 42), p(620, 564, 34)],
      size(6, 7, 5.5, 5.2, 3.7),
      skin,
      15,
      8
    )
    for (let j = 0; j < 4; j++) {
      m.curl(
        [p(618, 564, 34), p(626, 564 + j, 31 + 2 * j), p(636 - j, 560 + 4 * j, 25 + 4 * j)],
        size(2.2, 1.5, 0.45),
        0x25251b,
        6,
        5
      )
    }
    assign(m, arm, 30)
  }
}

function limb(m, path, joint, shine = 0) {
  const n = m.world.cpu ? 8 : 16
  const g = sweep(
    m,
    path.map(([x, y, z, ...r]) => [...at(x, y, z), ...size(...r)]),
    (x, y, z, i) => {
      const along = Math.floor(i / n) / (path.length - 1)
      const crest = Math.max(0, Math.cos((TAU * i) / n + (z < 0 ? Math.PI : 0) + 0.47 - 0.68 * along))
      const fleck = crest ** 9 * pulse(along, 0.17, 0.36, 0.52, 0.77)
      return skin(x, y, z, i).lerp(pearl, shine * fleck)
    },
    n
  )
  bind(g, joint)
}

// The folded toes overlap in profile. The longest two curl past the
// narrow web, which is visible from underneath.
function foot(m, origin, direction, joint) {
  const along = new Vector3(...direction).normalize()
  const across = new Vector3(along.y, -along.x, 1.37).normalize()
  const up = new Vector3().crossVectors(along, across)
  const base = new Vector3(...origin)
  const point = (u, v, w) =>
    base
      .clone()
      .addScaledVector(along, u * unit)
      .addScaledVector(across, v * unit)
      .addScaledVector(up, w * unit)
      .toArray()
  const web = rings(
    m,
    6,
    m.world.cpu ? 16 : 32,
    (j, a) => {
      const t = j / 5
      const f = Math.cos(a)
      const edge = 24 + 2 * Math.cos(4 * Math.PI * f) - 5 * f * f
      return point(t * edge, (3.5 + 5.5 * t) * f, (3.1 - 2.9 * t) * Math.sin(a))
    },
    skin
  )
  bind(web, joint)
  for (const [i, length] of [30, 43, 54, 61, 37].entries()) {
    const spread = (i - 2) * 0.135
    const points = [0, 0.25, 0.47, 0.73, 0.86, 1].map((t) => {
      const u = length * t
      return point(u, spread * (7 + u), 0.09 * u - 8 * t ** 3)
    })
    bind(m.curl(points, size(2.7, 2.3, 1.8, 1.15, 1.05, 0.28), skin, 10, 6), joint)
  }
}

const far = {
  thigh: [
    [557, 525, 24, 8],
    [548, 524, 31, 20],
    [534, 521, 38, 23],
    [517, 509, 42, 21],
    [503, 502, 46, 17],
    [490, 497, 47, 15],
    [481, 497, 47, 10],
    [477, 498, 47, 0.3],
  ],
  shin: [
    [496, 492, 47, 1],
    [490, 497, 47, 12],
    [480, 506, 51, 14],
    [467, 518, 56, 13],
    [450, 534, 60, 9],
    [438, 541, 62, 9],
    [431, 541, 62, 0.4],
  ],
  ankle: [
    [441, 546, 62, 0.5],
    [438, 541, 62, 9],
    [430, 534, 64, 8],
    [420, 518, 66, 7],
    [414, 508, 66, 5],
    [410, 502, 66, 0.5],
  ],
  direction: [0.62, 0.78, 0],
}
const near = {
  thigh: [
    [560, 544, -24, 9],
    [564, 551, -32, 20],
    [574, 565, -40, 24],
    [591, 583, -47, 22],
    [604, 599, -54, 16],
    [612, 619, -57, 14],
    [611, 628, -57, 10],
    [608, 633, -57, 0.4],
  ],
  shin: [
    [620, 620, -57, 1],
    [612, 621, -57, 13],
    [598, 623, -60, 15],
    [579, 621, -62, 14],
    [560, 617, -61, 11],
    [542, 613, -60, 11],
    [533, 613, -60, 0.4],
  ],
  ankle: [
    [542, 605, -60, 0.4],
    [542, 613, -60, 10],
    [542, 625, -63, 9],
    [546, 636, -65, 7],
    [549, 645, -66, 5],
    [551, 651, -66, 0.3],
  ],
  direction: [-0.22, -0.97, 0],
}

function leg(m, path, joint) {
  const { thigh, shin, ankle, direction } = path
  const hip = at(...thigh[0]),
    knee = at(...shin[1]),
    heel = at(...ankle[1]),
    toes = at(...ankle[3])
  limb(m, thigh, joint, path === near ? 0.58 : 0.2)
  limb(m, shin, joint + 1, 0.13)
  limb(m, ankle, joint + 2)
  foot(m, toes, direction, joint + 3)
  return (b, swing, flex) => {
    pivot(b[joint], b[20], hip, 0.4 * swing, -0.35 * flex, swing + 0.55 * flex)
    pivot(b[joint + 1], b[joint], knee, 0, 0, -1.34 * flex)
    pivot(b[joint + 2], b[joint + 1], heel, 0, 0.46 * flex, swing + 1.17 * flex)
    pivot(b[joint + 3], b[joint + 2], toes, -0.46 * flex, 0, -0.65 * swing + 0.68 * flex)
  }
}

export function caughtFrog(m) {
  body(m)
  const upper = leg(m, far, 22)
  const lower = leg(m, near, 26)
  const shoulder = at(607, 546)
  const eyeHeight = at(630, 542)[1]
  return ({ b, id, phase }, t) => {
    const s = ((t % 16.42) - 10.91) * 1.69 * cueSpeed(id, Math.floor(t / 16.42))
    const frame = 20 * s,
      k = Math.floor(frame),
      env = calls.croak.samples
    const call = mix(env[k] ?? 0, env[k + 1] ?? 0, frame - k)
    const breath = Math.sin(4.17 * t + phase)
    // Resolve gravity in the skull's frame. The grip follows the upper
    // tooth exactly while the hips and feet lag behind a nod.
    const head = b[3].elements,
      bill = b[12].elements
    const open = -(head[4] * bill[0] + head[5] * bill[1] + head[6] * bill[2])
    const swing = -0.087 * head[1] + 0.005 * breath
    pivot(b[20], b[3], grip, 0.091 * head[9], 0, swing)
    const swell = 0.04 * breath + 0.23 * call
    b[21]
      .makeScale(1, 1 + swell, 1 + 0.06 * call)
      .setPosition(0, -1.115 * swell, 0)
      .premultiply(b[20])
    upper(b, 0.54 * swing, 0.52 * open + 0.094 * pulse(s, -0.03, 0.16, 0.28, 0.74))
    lower(b, 0.76 * swing, -0.61 * open - 0.125 * pulse(s, 0.11, 0.29, 0.46, 0.95))
    pivot(b[30], b[20], shoulder, 0, 0, 0.026 * breath + 0.081 * call)
    const shut = 0.91 * blink(t, id + 37)
    b[31]
      .makeScale(1, 1 - shut, 1)
      .setPosition(0, eyeHeight * shut, 0)
      .premultiply(b[20])
  }
}
