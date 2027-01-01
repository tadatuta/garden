import { cueSpeed } from './events.js'
import { Matrix4, Vector3 } from 'three'
import { calls } from './calls.js'
import { clamp, color, mix } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, pivot, pulse, random } from './rig.js'
import { sweep } from './sculpt.js'
import { animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)

// The brightest strokes run back from the shoulder across the rounded ribs.
// Only the longer guard hairs break the silhouette along the crest.
function bristles(m) {
  const skin = m.shapes[0]
  const { position: p, color: c, joints: j, normal: n } = skin.attributes
  const coal = color(0x272420),
    ash = color(0x88877a),
    silver = color(0xe4e4cd)
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (y < 0.22) continue
    const ridge = bell((x - 0.17) / 0.67) * clamp((y - 1.04) * 2.6)
    const flank = bell((x + 0.3) / 0.34) * bell((y - 0.71) / 0.23)
    const shield = bell((x - 0.45 + 0.88 * (y - 1.25)) / 0.3) * bell((y - 1.33) / 0.3)
    const hip = bell((x + 0.58) / 0.24) * bell((y - 1.31) / 0.18)
    // Taper the last neck rings into the cheeks. Over this short neck the
    // generic sweep doubles back above the socket of the ear.
    const tip = j.getX(i) === 3 ? 1 - j.getZ(i) / 255 : j.getY(i) === 3 ? j.getZ(i) / 255 : 0
    const tuck = clamp(tip * 4)
    const poll = clamp((x - 0.57) * 4) * clamp((y - 1.15) * 3.8)
    p.setX(i, mix(x - 0.079 * poll, 0.88 + 0.071 * tip, tuck))
    p.setY(i, mix(y + 0.105 * ridge - 0.11 * flank - 0.134 * poll, 1.107, tuck * 0.86))
    p.setZ(i, z * (1 + 0.09 * shield + 0.085 * flank - 0.85 * tuck))
    const stroke = 25 * x + 29 * y + 2.2 * Math.sin(5 * Math.abs(z))
    const streak = clamp(Math.sin(stroke + 0.6 * Math.sin(12 * x))) ** 2
    const grain = Math.sin(2.13 * stroke + 1.36 * Math.sin(21 * z))
    dye
      .copy(coal)
      .lerp(ash, clamp(0.15 * clamp((y - 0.33) * 1.65) + 0.31 * ridge + 0.19 * hip + 0.21 * shield))
      .lerp(silver, shield * (0.31 + 0.27 * streak) + 0.12 * hip * streak)
      .multiplyScalar(0.95 + 0.09 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()
  // Scallops on the low belly of the nursing sow, just behind the foreleg.
  for (const d of [-1, 1]) {
    for (const x of [-0.34, -0.18, -0.02, 0.14, 0.3]) {
      let best = Infinity,
        root
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0.75) continue
        const distance = (p.getX(i) - x) ** 2 + (p.getZ(i) - d * 0.104) ** 2
        if (distance < best) {
          best = distance
          root = i
        }
      }
      const lobe = m.oval([x, p.getY(root) + 0.021, d * 0.104], [0.068, 0.078, 0.054], 0x30271f, [], 10)
      bind(lobe, j.getX(root), j.getY(root), j.getZ(root) / 255)
    }
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const up = n.getY(i)
    if (x < -0.98 || x > 0.79 || y < 0.91 || up < -0.13) continue
    const ridge = clamp((up - 0.19) * 1.36) * bell((x - 0.16) / 0.72)
    if (random(i, 18) > (m.world.cpu ? 0.27 : 0.5) * (0.52 + 1.6 * ridge)) continue
    const length = (0.066 + 0.168 * ridge) * (0.62 + random(i, 15) * 0.67)
    const dx = length * (0.87 + 0.29 * random(i, 22))
    const dz = n.getZ(i) * 0.032
    const shine = random(i, 27)
    dye
      .fromBufferAttribute(c, i)
      .lerp(silver, shine ** 3 * (0.12 + 0.71 * ridge))
      .multiplyScalar(0.83 + shine * 0.36)
    const lock = m.curl(
      [
        [x, y - 0.023 * up, z - 0.42 * dz],
        [x - 0.37 * dx, y + 0.49 * length, z + 0.41 * dz],
        [x - dx, y + length, z + dz],
      ],
      [0.004, 0.004 + 0.004 * ridge, 0.0002],
      () => dye,
      5,
      4
    )
    bind(lock, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

// Keep the lids, the cheeks and the folded ears. The painted snout is
// slim and turned up, with short teeth visible against the green hill.
function snout(m) {
  const dye = color(0),
    soot = color(0x292620),
    lead = color(0xaaa99a)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints } = g.attributes
    const bone = joints.getX(0)
    if (g === m.shapes[0] || bone >= 12 || bone === 8 || bone === 9) return true
    if (bone === 2 || bone === 5 || bone === 10) return false
    g.computeBoundingBox()
    if (g.boundingBox.min.x > 1.35) return false
    const ear = bone === 6 || bone === 7
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (ear) {
        const f = clamp((y - 1.205) / 0.21)
        const fold = bone === 6 ? 0.035 : 0.094
        p.setXYZ(i, x + 0.102 - fold * f * f, y + (0.245 - 0.25 * fold) * f, z * 1.21)
        dye
          .fromBufferAttribute(c, i)
          .lerp(soot, 0.37)
          .lerp(lead, 0.46 * f * f)
      } else {
        const tip = clamp((x - 1.23) / 0.41)
        const mid = z - 0.086 * (x - 1.012)
        p.setXYZ(i, x + 0.127 * tip, y + tip * (0.46 * (1.08 - y) + 0.07 * tip), z - 0.28 * tip * mid)
        const blaze = bell(mid / 0.054) * clamp((y - 1.07) * 7)
        const cheek = bell((x - 1.103) / 0.139) * bell((y - 1.059) / 0.049)
        dye
          .fromBufferAttribute(c, i)
          .lerp(soot, 0.5)
          .lerp(lead, 0.65 * blaze + 0.38 * cheek)
          .multiplyScalar(0.94 + 0.12 * Math.sin(81 * y + 24 * x + 76 * z))
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    return true
  })
  // Carry the jowls into the neck as the head swings across the shoulder.
  const cheek = m.oval([0.909, 1.107, 0], [0.259, 0.287, 0.252], 0x383733, [], 24)
  bind(cheek, 3, 4, (x) => clamp((x - 0.738) * 3.3))
  const upper = m.shapes.length
  m.oval([1.755, 1.118, 0.056], [0.049, 0.066, 0.101], 0x392f28, [0, -0.086, 0.18], 21)
  for (const d of [-1, 1]) {
    m.oval(
      [1.793, 1.13, 0.056 + d * 0.045],
      [0.01, 0.029, 0.017],
      0x15120f,
      [0.23 * d, -0.31 * d, 0.17],
      14
    )
    for (const x of [1.54, 1.672]) {
      const z = 0.05 + 0.064 * d
      m.curl(
        [
          [x, 1.059, z],
          [x + 0.004, 1, z],
          [x + 0.013, x > 1.6 ? 0.982 : 0.932, z + 0.006 * d],
        ],
        [0.021, 0.012, 0.001],
        0xb3a073,
        9,
        6
      )
    }
  }
  assign(m, upper, 4)
  const lower = m.shapes.length
  sweep(
    m,
    [
      [1.1, 0.982, 0, 0.074, 0.043],
      [1.206, 0.927, 0.016, 0.158, 0.096],
      [1.31, 0.907, 0.026, 0.15, 0.079],
      [1.428, 0.918, 0.038, 0.113, 0.053],
      [1.56, 0.942, 0.05, 0.085, 0.043],
      [1.672, 0.976, 0.056, 0.069, 0.032],
      [1.718, 0.989, 0.056, 0.003, 0.002],
    ],
    (x, y) => color(0x332b21).lerp(color(0x855546), clamp((y - 0.94) * 15)),
    16,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    const z = 0.042 + d * 0.074
    m.curl(
      [
        [1.455, 0.92, z],
        [1.45, 0.975, z + 0.012 * d],
        [1.433, 1.02, z + 0.021 * d],
      ],
      [0.022, 0.014, 0.001],
      0xb4a076,
      9,
      6
    )
  }
  assign(m, lower, 5)
}

function curls(m) {
  const path = [
    [-0.95, 1.204, 0],
    [-1.163, 1.121, 0],
    [-1.298, 1.118, 0.003],
  ]
  // The root dips from the rump and rises into an open double turn.
  for (let i = 0; i <= 22; i++) {
    const t = i / 22,
      a = 10.5 * t - 1.11,
      radius = mix(0.103, 0.049, t)
    path.push([-1.348 - 0.186 * t + radius * Math.cos(a), 1.222 + radius * Math.sin(a), 0.103 * t])
  }
  const tail = m.curl(path, [0.044, 0.027, 0.016, 0.013, 0.012, 0.008, 0.002], 0x29231c, 55, 7)
  bind(tail, 10, 11, (x) => clamp((-x - 1.084) * 6))
}

export function hillBoar(m, beast) {
  snout(m)
  bristles(m)
  curls(m)
  const period = 14.7,
    at = 5.23,
    pitch = 0.93
  beast.voice = ['grunt', 12, 0.264, period, pitch, 'huff']
  beast.voiceCue = [period, at]
  beast.voiceJoint = 4
  beast.voicePoint = [1.667, 1.018, 0.056]
  const turn = new Matrix4(),
    inverse = new Matrix4()
  let probed = false
  return (a, t, eye) => {
    // The base gait already plants all four hooves on the slope. The sow
    // can still call mid-stride, but only roots when she comes to rest.
    // The upturned nose touches the slope on its outer rim when digging.
    if (beast.muzzle && !probed) {
      for (const z of [0.01, 0.056, 0.102])
        beast.muzzle.push(new Vector3(1.8, 1.085, z), new Vector3(1.803, 1.107, z))
      probed = true
    }
    animalMotion(a, t, eye)
    const { b, id } = a
    const u = t % period,
      cycle = Math.floor(t / period)
    const note = (u - at) * pitch * cueSpeed(id, cycle) * 20
    const k = Math.floor(note),
      env = calls.grunt.samples
    const voice = cycle % 3 === 1 ? 0 : mix(env[k] ?? 0, env[k + 1] ?? 0, note - k)
    const call = pulse(u, at - 0.69, at, at + 2.37, at + 3.031)
    const root = pulse(u, 0.32, 1.21, 2.78, 3.79) * (1 - (a.stride?.weight ?? 0))
    const scrape = root * Math.sin(6.21 * u)
    inverse.copy(b[4]).invert()
    pivot(
      turn,
      b[4],
      [0.91, 1.13, 0],
      0.07 * scrape,
      0.29 * call + 0.185 * scrape,
      -0.259 - 0.142 * root + 0.228 * call + 0.054 * voice + 0.089 * scrape
    )
    turn.multiply(inverse)
    for (let i = 4; i <= 9; i++) b[i].premultiply(turn)
    pivot(b[5], b[4], [1.176, 0.963, 0.014], 0, 0, -0.113 - 0.198 * voice - 0.05 * call + 0.056 * root)
    for (const d of [-1, 1]) {
      const twitch = pulse(
        u,
        at + 0.34 * d - 0.26,
        at + 0.34 * d,
        at + 0.34 * d + 0.18,
        at + 0.34 * d + 0.57
      )
      pivot(
        turn,
        b[0],
        [0.903, 1.23, d * 0.145],
        d * (0.23 * twitch - 0.205 * call),
        0.22 * d * call,
        0.093 * scrape - 0.26 * twitch
      )
      b[d < 0 ? 6 : 7].multiply(turn)
    }
    const flick = pulse(u, at + 0.47, at + 0.79, at + 1.42, at + 2.18) * Math.sin(8 * u)
    pivot(b[11], b[10], [-1.22, 1.122, 0], 0.36 * flick, 0.19 * flick, -0.4 * flick)
    clearHead(a)
  }
}
