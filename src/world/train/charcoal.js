import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const coal = color(0x242327),
  jet = color(0x17161a),
  russet = color(0x87472e),
  iron = color(0x656873),
  ash = color(0xa49789),
  linen = color(0xf6ebd4)
const nose = 24,
  forelock = 25,
  maneRoot = 26
const rise = 0.061,
  reach = 0.055,
  yaw = -0.086

// Add paint samples over the big planes of the shoulder and croup. Bisect
// the same edge on both faces, only where the two skin weights agree in
// their choice of joints. The original crest indices remain available.
function subdivide(g) {
  const { position: p, joints: j } = g.attributes
  const pos = Array.from(p.array),
    bones = Array.from(j.array),
    triangles = []
  const edges = new Map()
  function mid(a, b) {
    if (a >= p.count || b >= p.count) return
    const u = p.getY(a) + p.getY(b),
      v = Math.abs(p.getZ(a) + p.getZ(b))
    if (u < 1.58 || u > 3.64 || v < 0.36) return
    const key = Math.min(a, b) * p.count + Math.max(a, b)
    if (edges.has(key)) return edges.get(key)
    const x = j.getX(a),
      y = j.getY(a)
    const flip = x !== j.getX(b)
    if (flip ? x !== j.getY(b) || y !== j.getX(b) : y !== j.getY(b)) return
    const k = pos.length / 3
    edges.set(key, k)
    bones.push(x, y, Math.round((j.getZ(a) + (flip ? 255 - j.getZ(b) : j.getZ(b))) / 2))
    for (let n = 0; n < 3; n++) pos.push((pos[a * 3 + n] + pos[b * 3 + n]) / 2)
    return k
  }
  function split(a, b, c) {
    const ab = mid(a, b),
      bc = mid(b, c),
      ca = mid(c, a)
    if (ab && bc && ca) triangles.push(a, ab, ca, ab, b, bc, bc, c, ca, ab, bc, ca)
    else if (ab) {
      split(a, ab, c)
      split(ab, b, c)
    } else if (bc) {
      split(b, bc, a)
      split(bc, c, a)
    } else if (ca) {
      split(c, ca, b)
      split(ca, a, b)
    } else triangles.push(a, b, c)
  }
  const src = g.index.array
  for (let i = 0; i < src.length; i += 3) split(src[i], src[i + 1], src[i + 2])
  g.setIndex(triangles)
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('joints', new BufferAttribute(new Uint8Array(bones), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(pos.length), 3))
  g.setAttribute('wind', new BufferAttribute(new Float32Array(pos.length / 3), 1))
}

// Broken, scalloped rings with a pale inner crescent. The spacing opens
// over the round of the croup and closes again towards the stifle.
function bloom(x, y, z) {
  const u = x * 6.1 + 0.34 * Math.sin(5 * y + z) + z
  const v = y * 6.9 - 0.73 * Math.cos(4.9 * x) + 0.25 * Math.sin(9 * z)
  let light = 0,
    shade = 0
  for (let row = Math.floor(v); row <= Math.ceil(v); row++) {
    const q = u + row * 0.5
    const seed = Math.round(q) + row * 31 + (z > 0 ? 317 : 0)
    const a = q - Math.round(q) + 0.28 * (random(seed) - 0.5)
    const b = v - row + 0.31 * (random(seed, 1) - 0.5)
    const angle = Math.atan2(b, a)
    const r = Math.hypot(a, b) * (1 + 0.1 * Math.cos(5 * angle + seed) + 0.29 * random(seed, 2))
    const f = 0.54 + 0.46 * random(seed, 3)
    light = Math.max(
      light,
      f * (0.54 * bell(r / 0.32) + (0.33 + 0.24 * Math.sin(angle)) * bell((r - 0.219) / 0.127))
    )
    shade = Math.max(shade, f * bell((r - 0.444) / 0.109))
  }
  return light - 0.31 * shade
}

function coat(g) {
  subdivide(g)
  const { position: p, color: c } = g.attributes
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const free = Math.max(ease(Math.abs(x + 0.09), 0.49, 0.67), 1 - ease(y, 1.08, 1.3))
    const side = ease(Math.abs(z), 0.065, 0.291) * ease(y, 0.58, 0.979)
    const neck = ease(x, 0.412, 0.916) * ease(y, 1.44, 2.118)
    const poll = bell((x - 0.806) / 0.193) * ease(y, 1.697, 2.121)
    const throat = ease(x, 1.044, 1.239) * bell((y - 1.862) / 0.221)
    const cord = bell((x - 0.98 - 0.46 * (y - 1.834)) / 0.093) * neck
    const blade = bell((x - 0.644 + 0.56 * (y - 1.24)) / 0.138) * bell((y - 1.24) / 0.364)
    const ham = bell((x + 0.817 - 0.33 * (y - 1.3)) / 0.228) * bell((y - 1.27) / 0.389)
    const hollow = bell((x + 0.431 + 0.32 * (y - 1.22)) / 0.138) * bell((y - 1.24) / 0.259)
    const chest = bell((x - 1.011) / 0.127) * bell((y - 1.389) / 0.254)
    const belly = bell((x + 0.174) / 0.314) * bell((y - 0.916) / 0.197)
    const relief = 0.032 * ham + 0.026 * blade - 0.018 * hollow + 0.018 * cord
    p.setXYZ(
      i,
      x + free * (reach * neck - 0.062 * poll - 0.11 * throat + 0.045 * chest),
      y + free * (rise * neck + 0.081 * poll + 0.056 * belly + 0.03 * ham),
      z + free * (Math.sign(z) * side * relief - 0.137 * neck * z)
    )
    const sheen = side * (0.35 * blade + 0.26 * ham + 0.31 * cord)
    const warm =
      0.52 * belly + 0.37 * hollow + 0.32 * throat + 0.27 * chest + 0.27 * bell((y - 0.75) / 0.206)
    const grain = Math.sin(51 * x + 14 * z - 7 * y) * Math.cos(53 * y + 21 * x)
    const strength = side * bell((y - 1.292) / 0.481) * clamp(0.24 + ham + 0.64 * blade + 0.39 * hollow)
    const dapple = strength > 0.01 ? strength * bloom(x, y, z) : 0
    const white =
      x < 0 && z > 0 ? 1 - ease(y + 0.034 * Math.sin(27 * x + 23 * z) + 0.011 * grain, 0.462, 0.518) : 0
    tint
      .copy(coal)
      .lerp(russet, warm)
      .lerp(iron, sheen)
      .lerp(jet, 0.65 * (1 - ease(y, 0.21, 0.65)) + 0.34 * poll)
      .lerp(ash, Math.max(0, dapple) * 0.69)
      .lerp(linen, white)
      .multiplyScalar(0.989 + 0.072 * grain + Math.min(0, dapple))
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// A long convex nose, a narrow chin and a strong cheek. The breath
// moves the lips of the nostril with the underlying hollow.
function head(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const tint = color(0)
  const skull = joint === 4 && p.count > 1000
  g.translate(-beast.reach, -beast.eye, 0).rotateY(-yaw)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    tint.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const f = clamp((y - 0.081) / 0.268)
      p.setXYZ(i, x + f * (z < 0 ? 0.192 : 0.121), y - 0.021 * f, z * (1 - 0.241 * f))
      tint.lerp(coal, 0.39).lerp(jet, 0.94 * ease(f, 0.62, 1))
    } else {
      const noseLine = ease(x, 0.167, 0.584)
      const ridge = bell((x - 0.363) / 0.162) * ease(y + 0.58 * x, 0.019, 0.12)
      const cheek = bell((x - 0.026) / 0.117) * bell((y + 0.159) / 0.092)
      const dx = x - 0.543,
        dy = y + 0.27
      const pad = bell(dx / 0.093) * bell(dy / 0.084)
      const opening = bell((0.65 * dx - 0.76 * dy) / 0.061) * bell((0.76 * dx + 0.65 * dy) / 0.039)
      p.setXYZ(
        i,
        x - 0.062 * noseLine + 0.022 * ridge,
        y - 0.149 * noseLine + 0.034 * ridge,
        z * (0.929 - 0.149 * noseLine + 0.118 * pad + 0.107 * cheek)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.57 * pad) * ease(Math.abs(z), 0.024, 0.079)))
      if (skull || joint === 5) {
        const brow = bell((x - 0.109) / 0.133) * bell((y - 0.079) / 0.043)
        const mouth = bell((x - 0.558) / 0.132) * bell((y + 0.373) / 0.066)
        tint
          .lerp(coal, 0.861)
          .lerp(iron, 0.46 * ridge + 0.24 * cheek)
          .lerp(russet, 0.39 * brow + 0.43 * mouth + 0.14 * cheek)
          .lerp(ash, 0.31 * pad)
          .lerp(jet, clamp(1.56 * opening))
      } else if (joint === 4) tint.lerp(coal, 0.56)
    }
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  g.rotateY(yaw).translate(beast.reach + reach, beast.eye + rise, 0)
}

function hair(i) {
  const dye = color(i % 6 ? 0x1e191b : 0x3c3639)
  const sheen = i % 4 ? iron : russet
  return (x, y, z) =>
    dye.clone().lerp(sheen, 0.122 + 0.117 * Math.sin(18 * y + 13 * z + 6 * x + 0.25 * i))
}

// Lay fine ribbons down the outer side in three overlapping waves.
// Each group has its own lag while sharing the neck's two skin weights.
function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  beast.roots = []
  for (let i = 0; i < 66; i++) {
    const u = i / 65,
      row = 12.88 + 4.09 * u,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.cos(19 * u),
      strand = Math.sin(i * 3.87)
    const d = i % 4 ? 1 : -1
    const w = d * (0.302 - 0.163 * u + 0.011 * strand)
    const fall = (0.29 + 0.273 * u + 0.051 * wave + 0.034 * strand) * (d > 0 ? 1 : 0.69)
    const trail = 0.041 + 0.179 * u + 0.024 * strand
    const lock = m.curl(
      [
        [x + 0.037, y - 0.049, 0],
        [x - 0.012, y + 0.062 + 0.012 * wave, w * 0.25],
        [x - 0.047, y + 0.029 + 0.018 * wave, w * 0.71],
        [x - 0.71 * trail, y - 0.24 * fall, w + 0.024 * d],
        [x - 0.46 * trail, y - 0.55 * fall, w + 0.068 * d],
        [x - 0.73 * trail + 0.021 * wave, y - 0.84 * fall, w + 0.12 * d],
        [x - trail, y - fall, w + 0.153 * d],
        [x - trail - 0.039, y - 1.03 * fall, w + 0.138 * d],
      ],
      [0.012, 0.026, 0.025, 0.023, 0.019, 0.013, 0.007, 0.0004],
      hair(i),
      22,
      5
    )
    const group = Math.floor(i / 22),
      bone = maneRoot + 2 * group
    if (i % 22 === 11) beast.roots.push([x, y, 0])
    bind(lock, bone, bone + 1, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -8; i <= 8; i++) {
    const t = i / 8,
      f = 0.021 * Math.cos(i * 4.13)
    const lock = m.curl(
      [
        [-0.123, 0.115, 0.034 * t],
        [0.003, 0.213 + f, 0.059 * t],
        [0.129, 0.203 + f, 0.079 * t - 0.032],
        [0.197, 0.114, 0.072 * t - 0.106],
        [0.24 + f, 0.027, 0.049 * t - 0.162],
        [0.224 + f, -0.053 + 0.036 * t, 0.032 * t - 0.197],
      ],
      [0.014, 0.021, 0.022, 0.018, 0.01, 0.0005],
      hair(i),
      16,
      5
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.034, 0.197))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, yaw, 0])
}

export function charcoal(m, beast) {
  coat(m.shapes[0])
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, joints: j, color: c } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint >= 4 && joint <= 9) head(g, joint, beast)
    if (joint === 10 || joint >= 12) {
      const hoof = p.getY(0) < 0.03
      const white = joint === 23
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        tint.fromBufferAttribute(c, i)
        if (joint === 10) {
          const streak = 0.5 + 0.5 * Math.sin(79 * z + 11 * x - 6 * y)
          tint.lerp(jet, 0.81).lerp(russet, 0.32 * streak * (1 - ease(y, 0.32, 1.42)))
          p.setX(i, x - 0.086 * (1 - ease(y, 0.51, 1.47)))
        } else if (hoof && white) tint.lerp(ash, 0.26 + 2.89 * y + 0.08 * Math.sin(127 * x + 89 * z))
        else if (!hoof) tint.lerp(white ? linen : coal, 0.9)
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
      if (joint === 10) g.computeVertexNormals()
    }
    return true
  })
  beast.reach += reach
  beast.eye += rise
  mane(m, beast)
  beast.voice = ['huff', 11.4, 0.184, 17.3, 0.947, 'whinny']
  beast.voiceCue = [beast.voice[3], 8.38]
  beast.voicePoint = [beast.reach + 0.482, beast.eye - 0.415, 0.042]
  beast.voiceJoint = 4
}

const turn = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, id, phase, beast } = a
  const {
    voice,
    voiceCue: [period, cue],
    voicePoint,
    eye,
    reach,
    roots,
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const whinny = cycle % 3 === 1
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const call = whinny ? mix(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  // Two uneven snorts. Dip on the first, then shake the forelock
  // sideways on the stronger release.
  const snort = whinny
    ? 0
    : 0.54 * pulse(s, 0.096, 0.337, 0.41, 0.61) + pulse(s, 0.851, 1.075, 1.176, 1.554)
  const draw = pulse(s, -0.71, -0.316, -0.176, 0.174)
  const lift = whinny ? pulse(s, -0.06, 0.375, 0.829, 2.253) : 0
  const shake = snort * Math.sin(17 * s)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  if (draw || snort || call || lift) {
    pivot(
      turn,
      b[4],
      [reach - 0.134, eye - 0.064, 0],
      0.091 * shake,
      0.136 * shake - 0.17 * lift,
      0.081 * draw - 0.132 * snort + 0.221 * lift + 0.026 * call
    )
    turn.multiply(inverse.copy(b[4]).invert())
    for (const j of [4, 8, 9]) b[j].premultiply(turn)
  }
  pivot(b[5], b[4], [reach + 0.091, eye - 0.169, 0], 0, 0, -0.123 * call - 0.026 * snort - 0.01 * breath)
  const flare = 0.034 * breath + 0.082 * draw + 0.157 * snort + 0.096 * call
  const [x, y, z] = voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + 1.43 * flare, 1 + flare)
    .setPosition(-x * flare, -1.43 * y * flare, -z * flare)
    .premultiply(b[4])
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (5.12 + d * 0.67), 1.12, 1.249, 1.351, 1.643)
    const listen = drift(t, id, 36 + d, 2.24)
    const prick = pulse(s + d * 0.137, -0.94, -0.37, 0.58, 1.97)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.087, eye + 0.115, 0.13 * d],
      d * (0.297 * flick + 0.11 * listen - 0.13 * prick),
      d * (0.398 * listen - 0.56 * flick + 0.151 * prick),
      0.352 * flick + 0.176 * snort - 0.11 * prick
    )
  }
  const step = 2 * ((a.rideTime ?? t) * (a.pace ?? 0) + phase),
    gait = a.gaitWeight ?? 1
  const sway = gait * Math.sin(step - 1.21)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.189, 0],
    0.097 * sway - 0.22 * shake,
    0.174 * shake,
    0.104 * sway + 0.173 * lift
  )
  for (let i = 0; i < roots.length; i++) {
    const wave = gait * Math.sin(step + 0.61 * i - 1.372)
    for (let j = 0; j < 2; j++)
      pivot(
        b[maneRoot + i * 2 + j],
        b[2 + j],
        roots[i],
        0.074 * wave - 0.035 * shake,
        0.028 * sway,
        0.068 * wave - 0.046 * snort
      )
  }
}
