import { CatmullRomCurve3, Vector3 } from 'three'
import { clamp, color } from '../paint.js'
import { clearHead } from './footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse } from './rig.js'
import { placeParts, sweep } from './sculpt.js'
import { alert, animalMotion } from './wildlife.js'

const bell = (x) => Math.exp(-x * x)

// The pale wedge below the tail continues down the backs of the thighs.
// Pull in the loin and give the haunches separate highlights as they turn.
function summerCoat(m) {
  const skin = m.shapes[0]
  const { position: p, color: c, joints } = skin.attributes
  const tawny = color(0x9c824f),
    dark = color(0x493922)
  const gold = color(0xc3a269),
    chalk = color(0xe0d6a9),
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const thigh = bell((x + 0.71 - 0.16 * (y - 1)) / 0.235) * bell((y - 1.25) / 0.34)
    const waist = bell((x + 0.346) / 0.166) * bell((y - 1.158) / 0.257)
    const saddle = bell(z / 0.078) * clamp((y - 1.54) * 7)
    const withers = bell((x - 0.52) / 0.28) * bell((y - 1.5) / 0.28)
    const neck = clamp((x + y - 2.04) * 1.42)
    const grain = Math.sin(38 * y - 13 * x + 4 * Math.cos(5 * x)) * Math.cos(21 * x + 36 * z)
    const flank = bell((y - 1.33) / 0.31) * bell((x + 0.14) / 0.83)
    const mottling = Math.sin(23 * x - 5 * y + Math.sin(13 * y)) * Math.cos(17 * y + 11 * z)
    const mask = -x - 0.68 - Math.abs(z) * 0.61 - (1.36 - y) ** 2 * 0.39 - 0.024 * grain
    const rump = clamp(mask * 18) * clamp((1.538 - y) * 16) * clamp((y - 0.46) * 4.8)
    p.setZ(i, z * (1 + 0.097 * thigh - 0.085 * waist + 0.061 * withers))
    p.setY(i, y + 0.07 * waist + 0.028 * withers)
    dye
      .copy(tawny)
      .lerp(gold, clamp(0.31 * thigh + 0.24 * withers + 0.23 * flank))
      .lerp(dark, clamp(0.72 * neck + 0.24 * waist + 0.52 * saddle + (1 - clamp(y * 1.47))))
      .lerp(chalk, 0.97 * rump + 0.25 * bell((y - 0.95) / 0.081) * bell(x / 0.357))
      .multiplyScalar(1 + 0.059 * grain + 0.081 * mottling * flank)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()
  // Break up the edge of the mirror with hairs growing down the thigh.
  const n = skin.attributes.normal
  for (let i = 0; i < p.count; i += m.world.cpu ? 3 : 2) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (x > -0.79 || y < 0.82 || y > 1.48 || n.getX(i) > -0.26) continue
    const len = 0.041 + 0.016 * Math.sin(3.87 * i)
    dye.fromBufferAttribute(c, i).multiplyScalar(0.99 + 0.114 * Math.cos(4.19 * i))
    const lock = m.curl(
      [
        [x + 0.008, y, z],
        [x - 0.006, y - len * 0.38, z * 1.012],
        [x - 0.014, y - len, z * 1.027],
      ],
      [0.003, 0.009, 0.0003],
      () => dye,
      6,
      4
    )
    bind(lock, joints.getX(i), joints.getY(i), joints.getZ(i) / 255)
  }
}

// The two dark crescents have fine, unbranched tips. One opens farther
// to the side while the other rises and turns back over the poll.
function crescents(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints } = g.attributes
    const bone = joints.getX(0)
    if (bone === 10) return false
    if (bone === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > beast.eye + 0.35) return false
    }
    if (bone >= 2 && bone <= 7) {
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i)
        if (bone === 2) {
          const light = 0.39 + 0.08 * Math.sin(46 * p.getZ(i) + 17 * y)
          c.setXYZ(i, light, light * 0.708, light * 0.419)
          continue
        }
        const gain = 0.73 + 0.24 * bell((y - 2.024) / 0.11)
        c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain, c.getZ(i) * gain)
      }
    }
    return true
  })
  const start = m.shapes.length
  for (const d of [-1, 1]) {
    const wide = d === 1
    m.curl(
      [
        [-0.067, 0.096, d * 0.114],
        [-0.1, 0.182, d * 0.173],
        [-0.106, 0.275, d * (wide ? 0.31 : 0.27)],
        [-0.067, 0.37, d * (wide ? 0.438 : 0.34)],
        [0.027, wide ? 0.478 : 0.495, d * (wide ? 0.497 : 0.356)],
        [0.128, wide ? 0.572 : 0.626, d * (wide ? 0.499 : 0.293)],
        [0.18, wide ? 0.667 : 0.705, d * (wide ? 0.451 : 0.212)],
      ],
      [0.063, 0.048, 0.039, 0.031, 0.023, 0.015, 0.001],
      (x, y, z) =>
        color(0x34271b)
          .lerp(color(0x72522d), 0.47 * bell((y - 0.18) / 0.16))
          .multiplyScalar(1 + 0.092 * Math.cos(104 * x + 71 * z + 13 * y)),
      30,
      10
    )
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, 0.227, 0.084], [0.826, 0.826, 0.826])
  assign(m, start, 4)
}

// Follow the double bend by arc length. A height-based gradient would
// turn the lower loop white again when it doubles back over the water.
const bones = [1, 10, 24, 25, 26, 11]
const stops = [0, 0.112, 0.37, 0.56, 0.767, 0.924]
function switchTail(m) {
  const line = new CatmullRomCurve3(
    [
      [-0.926, 1.506, 0],
      [-1.173, 1.543, 0.064],
      [-1.701, 1.507, 0.166],
      [-1.974, 1.39, 0.226],
      [-2.045, 1.172, 0.301],
      [-1.938, 1.027, 0.35],
      [-1.663, 0.899, 0.365],
      [-1.674, 0.739, 0.414],
      [-1.822, 0.724, 0.43],
      [-2.031, 0.826, 0.463],
      [-2.121, 0.791, 0.516],
      [-2.155, 0.69, 0.56],
    ].map((p) => new Vector3(...p))
  )
  const rows = m.world.cpu ? 68 : 96
  const sides = m.world.cpu ? 8 : 12
  const stations = line.getSpacedPoints(rows).map((p, i) => {
    const f = i / rows
    const r = (0.049 - 0.029 * f + 0.027 * bell(f / 0.083)) * clamp((1.003 - f) * 9)
    return [...p, r, r * 0.9]
  })
  const tail = sweep(
    m,
    stations,
    (_, y, z, i) => {
      const f = Math.floor(i / sides) / rows
      const groove = Math.cos((10 * Math.PI * (i % sides)) / sides + 4 * f)
      return color(0xe4cc93)
        .lerp(color(0x35231e), clamp((f - 0.236) * 3.33))
        .multiplyScalar(1 + 0.102 * groove + 0.056 * Math.sin(37 * y + 13 * z))
    },
    sides
  )
  chain(tail, sides, bones, stops)
  return stops.map((f) => line.getPointAt(f).toArray())
}

export function reedStag(m, beast) {
  crescents(m, beast)
  summerCoat(m)
  const anchors = switchTail(m)
  const period = 18.61,
    at = 2.07,
    pitch = 1.114
  beast.voice = ['stag', 14.8, 0.255, period, pitch, 'huff']
  beast.voiceCue = [period, at]
  beast.voicePoint = [1.451, 1.981, -0.094]
  beast.voiceJoint = 4
  return (a, t, eye) => {
    // Keep the stag on watch. The shared gait still plants each hoof
    // on the sloping bank and transfers the weight across the shoulders.
    a.fixed = true
    animalMotion(a, t, eye)
    const { b, id, phase } = a
    const walk = a.stride?.weight ?? (a.pace ? 1 : 0)
    const step = a.stride?.angle ?? 0
    const u = (t % period) - at
    const listen = pulse(u, -1.24, -0.51, 2.37, 4.36)
    const huff = Math.floor(t / period) % 3 === 1
    const s = u * pitch
    const call = huff ? pulse(s, 0.81, 1.04, 1.18, 1.51) : pulse(s, 1.24, 1.48, 1.92, 2.49)
    const notice = pulse(t - (a.noticedAt ?? -99), 0.075, 0.68, 1.58, 2.67)
    const back = (1 - walk) * (1 - notice) * (1 - 0.91 * listen)
    const turn = 1.965 * back + 0.156 * drift(t, id, 17, 3.47) + alert(a, t, eye)
    const nod = 0.071 * drift(t, id, 24, 2.17) + 0.038 * walk * Math.sin(step * 2) + 0.154 * call
    pivot(b[2], b[1], [0.528, 1.383, 0], 0, 0.257 * turn, 0.111 * back + nod * 0.37)
    pivot(b[3], b[2], [0.89, 1.77, 0], 0, 0.327 * turn, 0.036 * listen + nod * 0.41)
    pivot(b[4], b[3], [0.919, 2.214, 0], -0.077 * back, 0.416 * turn, nod - 0.054 * back)
    pivot(b[5], b[4], [1.132, 2.091, 0], 0, 0, -call * (huff ? 0.048 : 0.136))
    const shut = blink(t, id + 33)
    for (const d of [-1, 1]) {
      const ear = pulse(u - 0.102 * d, -1.68, -1.37, 1.03, 2.57)
      const flick = pulse((t + phase + d * 0.51) % (4.2 + d * 0.72), 0.08, 0.194, 0.282, 0.57)
      pivot(
        b[d < 0 ? 6 : 7],
        b[4],
        [0.962 + 0.024 * d, 2.323, 0.018 + d * 0.106],
        d * (0.162 + 0.35 * flick - 0.19 * ear),
        d * (0.416 * ear + 0.28 * notice) + 0.14 * drift(t, id, 9 + d, 1.67),
        -0.184 * flick
      )
      b[d < 0 ? 8 : 9]
        .makeScale(1, 1 - 0.94 * shut, 1)
        .setPosition(0, 2.271 * 0.94 * shut, -d * 0.012 * shut)
        .premultiply(b[4])
    }
    // The root swings first. The return wave reaches the dark tip after
    // the head has turned. Fold the tail to one side during a walk.
    for (let i = 1; i < bones.length; i++) {
      const lag = t - i * 0.143
      const wave = pulse((lag + phase) % 6.73, 1.04, 1.63, 1.92, 3.51)
      const swing = (0.041 + 0.077 * wave) * (1 - 0.64 * walk) * Math.sin(lag * 2.47 + phase)
      pivot(
        b[bones[i]],
        b[bones[i - 1]],
        anchors[i - 1],
        swing * 0.54,
        swing + (i === 1 ? 1.36 * walk : 0),
        0.019 * Math.cos(1.81 * lag) - 0.039 * wave - 0.016 * walk * Math.cos(step - i)
      )
    }
    clearHead(a)
  }
}
