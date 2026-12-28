import { cueSpeed } from '../events.js'
import { CatmullRomCurve3, MathUtils, Matrix4, Vector3 } from 'three'
import { terrainY } from '../grove.js'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, sweep, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const chalk = color(0xf9f5df),
  flax = color(0xdcd2a9),
  stone = color(0x777665),
  olive = color(0x504c38),
  horn = color(0x393025),
  rose = color(0xb98673)
const dip = 0.068,
  nostrils = 29,
  forelock = 30

// Seen from behind, both thighs have light down the back, a much
// darker outside plane, and one thin light continuing below the hock.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const w = Math.abs(z),
      side = Math.sign(z)
    const rear = 1 - ease(x, -0.66, -0.17)
    const neck = ease(x, 0.409, 0.875) * ease(y, 1.494, 2.116)
    const thigh = bell((x + 0.756 - 0.27 * (y - 1.179)) / 0.276) * bell((y - 1.171) / 0.335)
    const flank = bell((x + 0.423 + 0.337 * (y - 1.15)) / 0.111) * bell((y - 1.201) / 0.208)
    const blade = bell((x - 0.546 + 0.375 * (y - 1.277)) / 0.143) * bell((y - 1.196) / 0.256)
    const hock = bell((y - 0.511) / 0.083) * rear
    const line = w - 0.235 * (1.12 - (0.17 * y) / 1.29)
    const shin = bell((y - 0.352) / 0.186)
    const crest = bell((w - 0.206) / 0.162) * bell((y - 1.256) / 0.363) * rear
    const free = 1 - ease(y, 1.087, 1.287)
    // Leave the back and the whole upper contour between the seats intact.
    p.setXYZ(
      i,
      x - 0.019 * hock - 0.047 * free * crest + 0.038 * neck,
      y - dip * neck + 0.036 * free * bell(x / 0.339) * bell((y - 0.905) / 0.225),
      z * (1 - 0.134 * neck) +
        free *
          side *
          (ease(w, 0.085, 0.26) * (0.029 * thigh - 0.018 * flank + 0.012 * blade) - 0.14 * line * shin)
    )
    const edge = ease(w, 0.232, 0.401) * bell((y - 1.113) / 0.449)
    const shade = bell((w - 0.036) / 0.119) * rear * bell((y - 0.947) / 0.301)
    const stroke = Math.cos(83 * z - 11 * y + 2 * Math.sin(5 * x)) * Math.sin(46 * y - 4 * x)
    const stocking = 1 - ease(y, 0.216, 0.925)
    const glint = bell((line + 0.017) / 0.026) * (shin + 0.51 * hock)
    dye
      .copy(flax)
      .lerp(chalk, clamp(0.38 + 0.54 * crest + 0.214 * blade + 0.218 * neck))
      .lerp(stone, clamp(0.659 * edge + 0.303 * flank + 0.185 * neck + 0.65 * stocking))
      .lerp(
        olive,
        clamp(0.48 * shade + 0.379 * bell((y - 0.158) / 0.074) + 0.26 * stocking * ease(line, 0, 0.042))
      )
      .lerp(chalk, 0.691 * glint)
      .multiplyScalar(0.976 + 0.043 * stroke + 0.08 * thigh + 0.058 * hock)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  // The old hanging tail covered an open ring on the rump. Include
  // the midpoint inserted on each of its edges by skinCage.
  const index = Array.from(g.index.array)
  const rim = []
  for (let i = 0; i < index.length; i += 12) {
    const a = index[i]
    if (a < 24 && index[i + 3] === (a + 1) % 24) rim.push(a, index[i + 1])
  }
  for (let i = 2; i < rim.length; i++) index.push(rim[0], rim[i], rim[i - 1])
  g.setIndex(index)
  g.computeVertexNormals()
}

function foot(g) {
  const { position: p, color: c } = g.attributes
  const hoof = p.getY(0) < 0.03
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const growth = Math.cos(96 * (x + 0.34 * y) + 61 * z)
    if (hoof) {
      // Dark toe and ground rim, two narrow silver lights at the heel.
      const a = (TAU * (i % 20)) / 20
      const pearl = bell((Math.sin(a) + 0.804) / 0.194) * bell((y - 0.056) / 0.046)
      dye
        .copy(horn)
        .lerp(stone, 0.103 + 3.38 * y + 0.085 * growth)
        .lerp(chalk, 0.784 * pearl)
    } else dye.copy(stone).lerp(flax, 0.214 + 0.167 * growth)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

// The face is hidden by the fish and its bearers. Continue the same
// ivory and warm grey through a fine bridge and a short, pale mane.
function face(g, joint, { reach, eye }) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  const skull = joint === 4 && p.count > 1000
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const rise = ease(y, 0.088, 0.345)
      p.setXYZ(
        i,
        x + (z > 0 ? 0.123 : 0.16) * rise,
        0.084 + 0.79 * (y - 0.084),
        z * (0.877 - 0.152 * rise)
      )
      dye.lerp(rose, 0.173).lerp(stone, 0.724 * ease(rise, 0.71, 1))
    } else {
      const bridge = ease(x, 0.157, 0.564)
      const hollow = bell((x - 0.321) / 0.111) * ease(y + 0.62 * x, -0.041, 0.126)
      const cheek = bell((x + 0.013) / 0.136) * bell((y + 0.158) / 0.098)
      const flare = bell((x - 0.544) / 0.112) * bell((y + 0.266) / 0.09)
      p.setXYZ(
        i,
        x - 0.041 * bridge,
        y - 0.071 * bridge - 0.018 * hollow,
        z * (0.872 - 0.116 * bridge + 0.089 * cheek + 0.102 * flare)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nostrils, Math.round(255 * clamp(1.6 * flare * ease(Math.abs(z), 0.035, 0.088))))
      if (skull || joint === 5) {
        const rim = bell((x - 0.544) / 0.063) * bell((y + 0.269) / 0.067)
        const mask = ease(x - 0.294 * y + 0.014 * Math.sin(68 * z + 17 * x), 0.452, 0.658)
        const orbit = bell((x - 0.111) / 0.133) * bell(y / 0.066)
        const blaze = bell(z / 0.066) * ease(y + 0.63 * x, -0.025, 0.087)
        dye
          .lerp(chalk, 0.52 * (1 - mask))
          .lerp(stone, 0.43 * orbit + 0.168 * mask)
          .lerp(rose, 0.57 * mask * (1 - rim))
          .lerp(chalk, 0.76 * blaze)
          .multiplyScalar(1 - 0.298 * rim + 0.036 * mask * Math.cos(106 * x + 74 * z))
      } else if (joint >= 8 && dye.r > 0.28 && dye.r < 0.55) dye.lerp(olive, 0.51)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach, eye - dip, 0)
}

function mane(m, { reach, eye }) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (i) => (j.getX(i) === 3 ? 255 - j.getZ(i) : j.getZ(i)) / 255
  for (let i = 0; i < 48; i++) {
    const t = i / 47,
      row = 12.96 + 4.02 * t,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const w = (i % 3 ? -1 : 1) * (0.21 - 0.1 * t)
    const fall = 0.143 + 0.041 * Math.sin(i * 2.5)
    const lock = m.curl(
      [
        [x + 0.038, y - 0.037, 0],
        [x - 0.013, y + 0.021, 0.24 * w],
        [x - 0.048, y + 0.014, 0.64 * w],
        [x - 0.065, y - 0.45 * fall, w],
        [x - 0.061 - fall * 0.39, y - fall, 1.13 * w],
      ],
      [0.012, 0.029, 0.026, 0.015, 0.0005],
      tone(i % 5 ? 0xd5c99d : 0xf8edcb, 0.953 + 0.128 * Math.sin(i * 1.66)),
      12,
      6
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.009,
      w = 0.018 * Math.sin(i * 4.62)
    const lock = m.curl(
      [
        [-0.098, 0.119, z],
        [-0.012, 0.19 + w, 1.12 * z],
        [0.125, 0.171 + w, 1.28 * z - 0.024],
        [0.218, 0.09 + w, z - 0.078],
        [0.249 + w, 0.016 + 0.69 * z, z - 0.046],
      ],
      [0.011, 0.028, 0.022, 0.011, 0.0005],
      tone(i % 4 ? 0xe6d8b0 : 0xfff7de, 0.983 + 0.096 * Math.cos(2.42 * i)),
      16,
      6
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.009, 0.239))
  }
  placeParts(m, start, [reach, eye, 0], [0, -0.086, 0])
}

// A single long taper, with fine longitudinal ridges. Bone 11 remains
// at the very end for the terrain probes in footing.js.
const bones = [1, 10, 24, 25, 26, 27, 28, 11]
const spine = [
  [-0.966, 1.529, 0],
  [-1.141, 1.451, -0.028],
  [-1.318, 1.226, -0.09],
  [-1.554, 0.963, -0.167],
  [-1.85, 0.721, -0.266],
  [-2.174, 0.503, -0.372],
  [-2.51, 0.323, -0.493],
  [-2.85, 0.215, -0.632],
].map((p) => new Vector3(...p))
const widths = [0.079, 0.087, 0.055, 0.044, 0.041, 0.038, 0.027, 0.001]
function tail(m) {
  const curve = new CatmullRomCurve3(spine)
  const sides = m.world.cpu ? 20 : 36,
    n = m.world.cpu ? 6 : 10
  const sections = Array.from({ length: n * (spine.length - 1) + 1 }, (_, i) => {
    const k = Math.min(spine.length - 2, Math.floor(i / n))
    const r = mix(widths[k], widths[k + 1], i / n - k)
    return [...curve.getPoint(i / n / (spine.length - 1)).toArray(), 0.9 * r, r]
  })
  const g = sweep(
    m,
    sections,
    (_, y, z, i) => {
      const angle = (TAU * (i % sides)) / sides
      const ridge = Math.cos(angle * 9 + 3.16 * y) + 0.5 * Math.sin(13 * angle - 5.7 * y)
      const underside = 0.5 - 0.5 * Math.sin(angle + 0.246)
      return chalk
        .clone()
        .lerp(flax, 0.25 + 0.52 * (1 - ease(y, 0.19, 0.98)))
        .lerp(olive, 0.471 * underside ** 3)
        .multiplyScalar(0.982 + 0.047 * ridge)
    },
    sides
  )
  bind(g, 1)
  const { position: p, joints: j } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / sides),
      f = row / n
    const k = Math.min(spine.length - 2, Math.floor(f))
    const angle = (TAU * (i % sides)) / sides
    const scale = 1 + 0.038 * Math.cos(angle * 9 + 3.16 * p.getY(i))
    const [x, y, z] = sections[row]
    p.setXYZ(i, x + scale * (p.getX(i) - x), y + scale * (p.getY(i) - y), z + scale * (p.getZ(i) - z))
    j.setXYZ(i, bones[k], bones[k + 1], Math.round(255 * (f - k)))
  }
  g.computeVertexNormals()
}

export function longtail(m, beast) {
  coat(m.shapes[0])
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints
    const joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12) foot(g)
    return true
  })
  beast.eye -= dip
  mane(m, beast)
  tail(m)
  beast.voiceCue = [28.6, 6.32]
  beast.voice = ['whinny', 11.8, 0.157, beast.voiceCue[0], 1.061, 'huff']
  beast.voicePoint = [beast.reach + 0.497, beast.eye - 0.342, 0.043]
  beast.voiceJoint = 4
}

const last = new Vector3(),
  next = new Vector3(),
  probe = new Vector3()
// Let the vertical pulse and lateral swing travel at different speeds.
// Solve the trailing coordinate from the length of each link so the
// fine point never stretches as the rest of the tail rises.
function trail({ b, ground, o }, step, gait, swish) {
  last.copy(spine[0]).applyMatrix4(b[1])
  for (let i = 1; i < spine.length; i++) {
    const f = i / (spine.length - 1),
      rest = spine[i]
    const side = 0.5 + 0.5 * Math.sin(step - 3.64 * f)
    const wave = 0.072 * gait * Math.sin(2 * step - 5.32 * f)
    next.copy(rest).applyMatrix4(b[1]).lerp(rest, f)
    next.y += f * (wave + 0.043 * swish)
    next.z += f * (0.128 * gait * side + 0.087 * swish)
    const span = rest.distanceToSquared(spine[i - 1])
    // The tip extends well beyond the hind hooves. On an uphill turn
    // sample each trailing link, then solve its length again after lifting.
    for (let iteration = 0; iteration < 4; iteration++) {
      next.x = last.x - Math.sqrt(Math.max(0, span - (next.y - last.y) ** 2 - (next.z - last.z) ** 2))
      if (!ground || i < 3) break
      probe.copy(next).applyMatrix4(o.matrixWorld)
      const gap = terrainY(ground, probe.x, probe.z) + 0.046 + widths[i] - probe.y
      if (gap < 0.0001) break
      next.y += gap / o.matrixWorld.elements[5]
    }
    b[bones[i]].makeTranslation(next.x - rest.x, next.y - rest.y, next.z - rest.z)
    last.copy(next)
  }
}

const nod = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const puff = cycle % 3 === 1
  const env = cuts.whinny[2]
  const f = 20 * s,
    k = Math.floor(f)
  const note = puff
    ? 0.24 * pulse(s, 0.017, 0.262, 0.673, 1.51)
    : mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const inhale = pulse(s, -0.61, -0.161, -0.031, 0.27)
  const raise = puff ? -0.57 * pulse(s, -0.121, 0.26, 0.482, 1.4) : pulse(s, -0.243, 0.341, 0.758, 2.158)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? (a.pace ? 1 : 0)
  const swish = pulse((t + phase) % 7.716, 1.341, 2.143, 2.374, 3.42)
  trail(a, step, gait, swish)
  // Keep the tilted sole placed by plantHoof(), loading the joint above it.
  for (const { i, hind, d } of beast.feet) {
    const angle = (step + (hind === d > 0 ? Math.PI : 0)) % TAU
    const load = gait * pulse(angle / (a.pace || 1) - (hind ? 0.038 : 0), 0, 0.064, 0.117, 0.269)
    b[i + 1].elements[13] -= 0.023 * load
    b[i + 1].elements[12] -= (hind ? 0.023 : 0.012) * load
  }
  const beat = gait * Math.sin(2 * step - 0.79)
  pivot(
    nod,
    b[4],
    [reach - 0.114, eye - 0.031, 0],
    0.032 * raise,
    -0.061 * inhale,
    0.138 * raise - 0.057 * inhale + 0.021 * beat
  )
  nod.multiply(inverse.copy(b[4]).invert())
  for (const j of [4, 8, 9]) b[j].premultiply(nod)
  const [x, y, z] = voicePoint
  const flare = 0.029 * breath + 0.067 * inhale + 0.121 * note
  b[nostrils]
    .makeScale(1 + flare, 1 + 1.54 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.54 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.078, eye - 0.169, 0], 0, 0, -0.154 * note - 0.008 * breath)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.173, 0],
    0.08 * beat,
    0.085 * inhale,
    -0.1 * raise + 0.156 * beat
  )
  for (const d of [-1, 1]) {
    const listen = drift(t, id, 49 + d, 2.31)
    const flick = pulse((t + phase) % (4.797 + d * 0.548), 0.247, 0.443, 0.518, 0.788)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.093, eye + 0.093, d * 0.119],
      d * (0.276 * flick + 0.134 * listen),
      d * (0.327 * listen - 0.53 * flick),
      0.271 * flick - 0.177 * inhale + 0.089 * listen
    )
  }
}

// The white animal's path runs over a crest while both neighbours are
// still downhill. Fold the neck at the withers before an ear touches the
// belly. Retain the flick of each ear and the independent jaw motion.
export function underFish({ o, b, beast }) {
  const { position: p, joints: j } = o.geometry.attributes
  const tips = []
  for (const id of [6, 7]) {
    for (const slope of [0, 0.5, 1, 2, 4]) {
      let best = -Infinity,
        at
      for (let i = 0; i < p.count; i++) {
        if (j.getX(i) !== id) continue
        const score = p.getY(i) - slope * p.getX(i)
        if (score > best) {
          best = score
          at = i
        }
      }
      tips.push({ rest: new Vector3().fromBufferAttribute(p, at), live: new Vector3(), id })
    }
  }
  const hinge = [0.528, beast.h + 0.093, 0]
  const head = [2, 3, 4, 5, 6, 7, 8, 9, nostrils, forelock]
  const into = new Matrix4(),
    turn = new Matrix4(),
    probe = new Matrix4(),
    v = new Vector3()
  function crowded(angle) {
    pivot(turn, b[0], hinge, 0, 0, -angle)
    probe.multiplyMatrices(into, turn)
    for (const { live } of tips) {
      v.copy(live).applyMatrix4(probe)
      if (v.y > -0.627 && v.z > -0.382) return true
    }
    return false
  }
  return (fish) => {
    into.copy(fish.matrix).invert().multiply(o.matrix)
    for (const { rest, live, id } of tips) live.copy(rest).applyMatrix4(b[id])
    if (!crowded(0)) return
    let low = 0,
      high = 0.47
    for (let i = 0; i < 10; i++) {
      const mid = (low + high) * 0.5
      if (crowded(mid)) low = mid
      else high = mid
    }
    pivot(turn, b[0], hinge, 0, 0, -high)
    for (const id of head) b[id].premultiply(turn)
  }
}
