import { cueSpeed } from '../events.js'
import { BufferAttribute, BufferGeometry, MathUtils, Triangle, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { skinCage } from '../anatomy.js'
import { assign, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, placeParts, surfaceSampler } from '../sculpt.js'

const sides = [-1, 1]
const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const pitch = color(0x171512),
  soot = color(0x272624),
  bark = color(0x3c3934),
  ash = color(0x716d5f),
  silver = color(0xaaa28a)
const reach = 1.238,
  eye = 0.911,
  yaw = 0.676
const head = (u, y, z = 0) => [
  reach + u * Math.cos(yaw) + z * Math.sin(yaw),
  y,
  -0.113 - u * Math.sin(yaw) + z * Math.cos(yaw),
]

// One skin from the haunch to the bridge of the nose. Turn the section
// planes gradually below the ears so the far eye comes into view.
const ridge = [
  [-1.091, 1.005, 1.004, 0.001],
  [-1.064, 1.184, 0.844, 0.155],
  [-0.998, 1.273, 0.771, 0.259],
  [-0.895, 1.349, 0.704, 0.352],
  [-0.761, 1.423, 0.672, 0.393],
  [-0.609, 1.482, 0.634, 0.405],
  [-0.457, 1.504, 0.596, 0.395],
  [-0.317, 1.505, 0.561, 0.387],
  [-0.112, 1.495, 0.514, 0.394],
  [0.049, 1.476, 0.516, 0.404],
  [0.201, 1.458, 0.508, 0.407],
  [0.354, 1.43, 0.51, 0.389],
  [0.493, 1.391, 0.517, 0.377],
  [0.643, 1.335, 0.555, 0.349],
  [0.782, 1.292, 0.619, 0.305],
  [0.888, 1.27, 0.654, 0.279, -0.009, 0.114],
  [0.961, 1.266, 0.655, 0.27, -0.019, 0.286],
  [1.032, 1.265, 0.647, 0.263, -0.027, 0.448],
  [1.101, 1.253, 0.645, 0.243, -0.036, 0.55],
  [1.153, 1.217, 0.649, 0.222, -0.055, 0.625],
  [1.203, 1.167, 0.661, 0.195, -0.086, yaw],
  [reach, 1.109, 0.655, 0.174, -0.113, yaw],
  [1.279, 1.026, 0.652, 0.141, -0.146, yaw],
  [1.308, 0.953, 0.649, 0.128, -0.169, yaw],
  [1.351, 0.883, 0.634, 0.115, -0.203, yaw],
  [1.414, 0.807, 0.625, 0.094, -0.254, yaw],
  [1.461, 0.76, 0.612, 0.078, -0.292, yaw],
  [1.482, 0.726, 0.615, 0.055, -0.309, yaw],
  [1.493, 0.66, 0.659, 0.001, -0.317, yaw],
]

function dye(x, y, z) {
  const light = bell((x + 0.021) / 0.588) * bell((y - 1.24 - 0.45 * x) / 0.345)
  const blade = bell((x - 0.547 - 0.318 * (y - 1)) / 0.139) * bell((y - 0.917) / 0.39)
  const hip = bell((x + 0.591 - 0.645 * (y - 0.799)) / 0.15) * bell((y - 0.745) / 0.34)
  const skull = bell((x - 1.161) / 0.293) * ease(y, 0.908, 1.247)
  const stripe = bell((z + 0.113 + 0.802 * (x - reach)) / 0.073) * ease(x, 1.136, 1.452)
  const under = 1 - ease(y, 0.555, 0.876)
  const leg = bell((y - 0.415) / 0.29)
  const grain = Math.cos(57 * x - 23 * y) * Math.sin(32 * z + 9 * x - 4 * y)
  return bark
    .clone()
    .lerp(soot, 0.52 * under + 0.43 * bell((x - 0.837) / 0.163))
    .lerp(ash, 0.76 * light + 0.88 * blade + 0.832 * hip + 0.805 * skull + 0.68 * stripe + 0.242 * leg)
    .lerp(pitch, 0.72 * (1 - ease(y, 0.019, 0.161)))
    .multiplyScalar(1 + 0.082 * grain)
}

function limb(m, foot) {
  const { i, d, hind } = foot
  const x = hind ? -0.705 : 0.547
  const step = d * (hind ? 0.191 : 0.208)
  foot.x = x + step
  foot.z = d * (hind ? 0.307 : 0.104)
  // The toes of the hind foot pass outside the front heel in a long
  // stride. Keep the forearms broad at the top, close-set at the wrist.
  const rows = hind
    ? [
        [0, 0.856, 0.242, 0.165],
        [0.022, 0.754, 0.226, 0.163],
        [0.014, 0.677, 0.199, 0.15],
        [-0.013, 0.604, 0.17, 0.135],
        [-0.038, 0.523, 0.144, 0.119],
        [-0.067, 0.442, 0.117, 0.103],
        [-0.087, 0.363, 0.105, 0.094],
        [-0.093, 0.303, 0.094, 0.087],
        [-0.076, 0.22, 0.092, 0.081],
        [-0.058, 0.153, 0.092, 0.081],
        [-0.02, 0.112, 0.115, 0.091],
        [0.05, 0.073, 0.183, 0.097],
        [0.063, 0.029, 0.193, 0.099],
        [0.065, 0, 0.185, 0.095],
        [0.065, -0.009, 0.128, 0.077],
        [0.065, -0.009, 0.001, 0.001],
      ]
    : [
        [0.018, 0.824, 0.181, 0.152],
        [0.005, 0.752, 0.173, 0.144],
        [-0.02, 0.678, 0.165, 0.136],
        [-0.039, 0.601, 0.148, 0.125],
        [-0.047, 0.519, 0.136, 0.113],
        [-0.043, 0.445, 0.125, 0.105],
        [-0.031, 0.368, 0.119, 0.094],
        [-0.019, 0.289, 0.114, 0.095],
        [-0.009, 0.22, 0.11, 0.092],
        [0.012, 0.153, 0.123, 0.09],
        [0.042, 0.119, 0.151, 0.095],
        [0.094, 0.076, 0.193, 0.094],
        [0.108, 0.031, 0.204, 0.095],
        [0.108, 0, 0.194, 0.096],
        [0.108, -0.009, 0.151, 0.081],
        [0.108, -0.009, 0.001, 0.001],
      ]
  const g = rings(
    m,
    rows.length,
    16,
    (j, a) => {
      const [u, y, w, r] = rows[j]
      const load = 1 - ease(y, 0.136, 0.949)
      return [x + u + load * step + w * Math.cos(a), y, mix(d * 0.229, foot.z, load) + r * Math.sin(a)]
    },
    dye
  )
  chain(g, 16, [1, i, i + 1, i + 2], [0, 3 / 15, 6 / 15, 10 / 15])
  return g
}

function hide(m, feet) {
  const n = 28
  const g = rings(
    m,
    ridge.length,
    n,
    (k, a) => {
      const [x, hi, lo, r, z = 0, turn = 0] = ridge[k]
      const v = r * Math.sin(a)
      return [x + v * Math.sin(turn), mix(lo, hi, 0.5 + 0.5 * Math.cos(a)), z + v * Math.cos(turn)]
    },
    dye
  )
  chain(g, n, [1, 2, 3, 4], [11 / 28, 14 / 28, 16 / 28, 18 / 28])
  const holes = []
  const limbs = feet.map((foot, port) => {
    holes.push([foot.d < 0 ? 15 : 6, foot.hind ? 1 : 10, 7, foot.hind ? 6 : 4])
    return { g: limb(m, foot), n: 16, cut: 0, port }
  })
  return skinCage(m, g, n, 0, ridge.length - 1, holes, limbs, (p, c, b) => {
    const { x, y, z } = p
    const blade = bell((x - 0.497 - 0.36 * (y - 0.957)) / 0.158) * bell((y - 0.949) / 0.336)
    const hip = bell((x + 0.644 - 0.506 * (y - 0.796)) / 0.196) * bell((y - 0.814) / 0.327)
    p.z += Math.sign(z) * ease(Math.abs(z), 0.134, 0.344) * (0.027 * blade + 0.016 * hip)
    if (y < 0.13) {
      p.y = Math.max(0, y)
      b[0] = [(z < 0 ? 12 : 18) + (x < 0 ? 3 : 0) + 2, 1]
      b.length = 1
    }
    const tint = dye(p.x, p.y, p.z)
    c.set(tint.r, tint.g, tint.b)
  })
}

// Lay tapered strokes directly on the subdivided hide. Walk the nearby
// triangles as the stroke crosses a fold and interpolate the rig at every
// station, especially where the moving shoulder runs into the flank.
function fur(m, g) {
  const { position: p, normal: n, color: c, joints: j } = g.attributes
  const at = Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i))
  const faces = at.map(() => [])
  const index = g.index.array
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      d = index[i + 2]
    const face = new Triangle(at[a], at[b], at[d])
    face.ids = [a, b, d]
    for (const v of face.ids) faces[v].push(face)
  }
  const points = [],
    shades = [],
    bones = [],
    normals = [],
    triangles = []
  const q = new Vector3(),
    pos = new Vector3(),
    axis = new Vector3(),
    side = new Vector3()
  const normal = new Vector3(),
    value = new Vector3(),
    weights = new Vector3()
  for (let seed = 0; seed < p.count; seed++) {
    if (random(seed, 31) > (m.world.cpu ? 0.242 : 0.44) || !faces[seed].length) continue
    const { x, y, z } = at[seed]
    if (y < 0.207 || (y > 1.39 && Math.abs(z) < 0.217) || n.getY(seed) < -0.671) continue
    const face = x > 0.963,
      leg = y < 0.593
    if (face && y < 1.018 && y > 0.834 && x > 1.083 && x < 1.41) continue
    const light = random(seed, 24) > 0.204
    const width = (face ? 0.0042 : 0.0056) * (0.51 + random(seed, 7))
    const length = (face ? 0.105 : leg ? 0.138 : 0.218) * (0.54 + 0.7 * random(seed, 8))
    const slope = face
      ? 0.55
      : leg
        ? 0.16 * Math.sign(x)
        : -0.27 - 0.68 * bell((x + 0.009) / 0.389) - 0.19 * bell((x + 0.67) / 0.18)
    axis.set(slope + 0.34 * (random(seed, 12) - 0.5), -1, face ? -0.43 : Math.sign(z) * 0.24)
    let v = seed,
      base = points.length / 3
    pos.copy(at[seed])
    normal.fromBufferAttribute(n, seed)
    for (let k = 0; k < 6; k++) {
      const t = k / 5
      axis.addScaledVector(normal, -axis.dot(normal)).normalize()
      q.copy(pos).addScaledVector(axis, k ? length / 5 : 0)
      let best = Infinity,
        hit
      for (const f of faces[v]) {
        f.closestPointToPoint(q, side)
        const dist = q.distanceToSquared(side)
        if (dist < best) {
          best = dist
          hit = f
          pos.copy(side)
        }
      }
      if (!hit || best > 0.00063 || !hit.getBarycoord(pos, weights)) break
      const load = new Map()
      normal.set(0, 0, 0)
      value.set(0, 0, 0)
      let peak = -1
      for (let l = 0; l < 3; l++) {
        const id = hit.ids[l],
          w = weights.getComponent(l)
        if (w > peak) {
          v = id
          peak = w
        }
        normal.addScaledVector(side.fromBufferAttribute(n, id), w)
        value.addScaledVector(side.fromBufferAttribute(c, id), w)
        const a = j.getX(id),
          b = j.getY(id),
          f = j.getZ(id) / 255
        load.set(a, (load.get(a) ?? 0) + w * (1 - f))
        load.set(b, (load.get(b) ?? 0) + w * f)
      }
      const [[a, u], [b, w] = [a, 0]] = [...load].sort((r, s) => s[1] - r[1])
      normal.normalize()
      side.crossVectors(axis, normal).normalize()
      const gain = Math.sin(Math.PI * t)
      const ink = light ? silver : pitch
      const tint =
        (light ? (face ? 0.178 : 0.151) : 0.187) * (0.5 + 1.47 * random(seed, 14)) * (0.24 + 0.76 * gain)
      for (const d of sides) {
        q.copy(pos)
          .addScaledVector(normal, 0.0012 + 0.0022 * gain)
          .addScaledVector(side, d * width * (0.04 + gain))
        points.push(q.x, q.y, q.z)
        normals.push(normal.x, normal.y, normal.z)
        shades.push(mix(value.x, ink.r, tint), mix(value.y, ink.g, tint), mix(value.z, ink.b, tint))
        bones.push(a, b, Math.round((255 * w) / (u + w)))
      }
      const i = base + 2 * k
      if (k) triangles.push(i - 2, i - 1, i, i - 1, i + 1, i)
    }
  }
  const strokes = new BufferGeometry()
  for (const [key, buf] of Object.entries({
    position: points,
    normal: normals,
    color: shades,
    joints: bones,
  }))
    strokes.setAttribute(
      key,
      new BufferAttribute(key === 'joints' ? new Uint8Array(buf) : new Float32Array(buf), 3)
    )
  strokes.setAttribute('wind', new BufferAttribute(new Float32Array(points.length / 3), 1))
  strokes.setIndex(triangles)
  m.shapes.push(strokes)
}

function paw(m, { i, x, z, d, hind }) {
  const first = m.shapes.length
  const coat = (_, y) => pitch.clone().lerp(bark, 0.57 * ease(y, 0, 0.088))
  for (let j = -2; j <= 2; j++) {
    const u = x + (hind ? 0.241 : 0.302) - 0.012 * j * j + 0.007 * j
    const w = z + d * 0.038 * j
    const r = 0.028 - 0.002 * j * j
    m.oval([u, 0.035, w], [0.086, 0.041, r], coat, [0, -0.083 * j * d, -0.19], 13)
    m.curl(
      [
        [u + 0.037, 0.063, w],
        [u + 0.068, 0.049, w + 0.004 * j * d],
        [u + 0.091, 0.027, w + 0.006 * j * d],
        [u + 0.102, 0.003, w + 0.008 * j * d],
      ],
      [0.009, 0.012, 0.007, 0.0004],
      (_, y) => pitch.clone().lerp(ash, 5.9 * y),
      8,
      6
    )
  }
  for (const g of m.shapes.slice(first)) {
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) p.setY(j, 0)
    g.computeVertexNormals()
  }
  assign(m, first, i + 2)
}

const earRoot = (d) => head(-0.207, 1.144, d * 0.177)
function ear(m, d) {
  const first = m.shapes.length
  const at = (f, a) => {
    const arc = Math.sqrt(1 - (f - 0.44) ** 2 / 0.56 ** 2)
    const rim = Math.sin(a) * arc
    const cup = Math.cos(a)
    const h = cup > 0 ? arc * (0.052 - 0.059 * cup * cup) : arc * (0.052 + 0.122 * cup)
    return [
      -0.187 - 0.037 * f + 0.843 * h - 0.058 * rim,
      1.111 + 0.262 * f - 0.017 * rim,
      d * (0.184 + 0.065 * f + 0.088 * rim + 0.537 * h),
    ]
  }
  const n = m.world.cpu ? 16 : 26
  rings(
    m,
    16,
    n,
    (j, a) => at(j / 15, -d * a),
    (_, y, z, i) => {
      const face = Math.cos((2 * Math.PI * i) / n)
      const depth = bell((y - 1.216) / 0.117)
      return soot
        .clone()
        .lerp(ash, 0.64 * ease(y, 1.147, 1.328) + 0.63 * bell((face - 0.18) / 0.36))
        .lerp(pitch, depth * ease(face, 0.284, 0.9))
    }
  )
  m.curl(
    Array.from({ length: 14 }, (_, j) => at(j / 13, -1.227)),
    [0.001, 0.008, 0.007, 0.004, 0.001],
    0x928971,
    15,
    6
  )
  // The turned rim catches light in two arcs around a dark hollow.
  for (const side of sides) {
    const line = Array.from({ length: 14 }, (_, j) => at(0.16 + (0.84 * j) / 13, side * 1.49))
    m.curl(
      line,
      [0.002, 0.006, 0.009, 0.007, 0.004],
      (_, y) => bark.clone().lerp(silver, ease(y, 1.17, 1.392) * 0.81),
      16,
      6
    )
    for (let k = 0; k < 6; k++) {
      const f = 0.27 + 0.098 * k
      m.curl(
        [at(f, side * 1.47), at(f + 0.05, side * 1.175), at(f + 0.103, side * 0.89)],
        [0.001, 0.005, 0.0002],
        k % 2 === 0 ? 0x76715d : 0x4b473b,
        6,
        4
      )
    }
  }
  assign(m, first, d < 0 ? 6 : 7)
}

function features(m, skin) {
  const first = m.shapes.length
  const sample = surfaceSampler(skin.clone().translate(-reach, 0, 0.113).rotateY(-yaw), 0.58, 1.265)
  for (const d of sides) {
    const line = (path, r, c) =>
      m.curl(
        path.map(([x, y, l]) => [x, y, d * (sample(x, y, 0.161) + l)]),
        r,
        c,
        13,
        6
      )
    line(
      [
        [-0.117, 0.975, -0.006],
        [-0.059, 0.974, -0.002],
        [0.002, 0.957, 0.001],
        [0.066, 0.927, -0.005],
      ],
      [0.001, 0.009, 0.007, 0.001],
      0x494539
    )
    line(
      [
        [-0.061, 0.924, 0.001],
        [-0.032, 0.888, 0.005],
        [0.008, 0.878, 0.003],
        [0.068, 0.893, -0.006],
      ],
      [0.001, 0.007, 0.005, 0.001],
      0x49453a
    )
    const eyeStart = m.shapes.length
    const z = sample(0, eye, 0.164)
    m.oval([0, eye, z * d], [0.049, 0.031, 0.019], 0x1d1712, [0, 0.51 * d, -0.366], 17)
    m.oval(
      [0.005, eye - 0.003, d * (z + 0.011)],
      [0.033, 0.025, 0.018],
      0x0e0c0a,
      [0, 0.46 * d, -0.31],
      16
    )
    m.oval([0.014, eye + 0.006, d * (z + 0.023)], [0.005, 0.004, 0.004], 0xc9b99b, [], 9)
    line(
      [
        [-0.065, 0.945, -0.007],
        [-0.031, 0.949, 0.008],
        [0.012, 0.938, 0.019],
        [0.051, 0.909, -0.004],
      ],
      [0.002, 0.009, 0.011, 0.001],
      0x211d18
    )
    assign(m, eyeStart, d < 0 ? 8 : 9)
    ear(m, d)
  }
  m.oval(
    [0.302, 0.668, 0],
    [0.046, 0.049, 0.065],
    (_, y) => pitch.clone().lerp(ash, 0.68 * ease(y, 0.669, 0.721)),
    [0, 0, -0.63],
    19
  )
  for (const d of sides) {
    m.oval([0.332, 0.667, 0.033 * d], [0.011, 0.019, 0.016], 0x100e0b, [0, -0.47 * d, -0.36], 13)
    m.curl(
      [
        [0.338, 0.672, 0.019 * d],
        [0.334, 0.684, 0.032 * d],
        [0.321, 0.685, 0.045 * d],
      ],
      [0.001, 0.004, 0.001],
      0x6d695d,
      8,
      5
    )
  }
  m.oval([0.153, 0.659, 0], [0.148, 0.025, 0.082], 0x261617, [0, 0, -0.242], 16)
  assign(m, first, 4)
  const jaw = m.shapes.length
  const rows = [
    [-0.129, 0.743, 0.668, 0.081],
    [-0.06, 0.744, 0.63, 0.144],
    [0.008, 0.712, 0.626, 0.133],
    [0.074, 0.694, 0.628, 0.113],
    [0.15, 0.676, 0.616, 0.096],
    [0.214, 0.646, 0.596, 0.079],
    [0.257, 0.629, 0.592, 0.057],
    [0.283, 0.616, 0.6, 0.031],
    [0.288, 0.608, 0.607, 0.001],
  ]
  rings(
    m,
    rows.length,
    20,
    (j, a) => {
      const [x, hi, lo, r] = rows[j]
      return [x, mix(lo, hi, 0.5 + 0.5 * Math.cos(a)), r * Math.sin(a)]
    },
    (x, y) => bark.clone().lerp(pitch, ease(y + 0.31 * x, 0.657, 0.714))
  )
  m.oval([0.152, 0.653, 0], [0.134, 0.014, 0.07], 0x5c322a, [0, 0, -0.266], 17)
  assign(m, jaw, 5)
  placeParts(m, first, head(0, 0), [0, yaw, 0])
}

export function bruin(m, beast) {
  m.shapes = []
  const coat = hide(m, beast.feet)
  for (const foot of beast.feet) paw(m, foot)
  fur(m, coat)
  features(m, coat)
  const back = surfaceSampler(coat.clone().rotateX(Math.PI / 2), -0.4, 0.4)
  beast.ridge = (x, z) => back(x, -z)
  beast.kind = 'bear'
  beast.eye = eye
  beast.reach = reach
  beast.step = { front: 'paw', hind: 'paw' }
  beast.voice = ['purr', 11.7, 0.176, 24.8, 0.728]
  beast.voiceCue = [24.8, 4.42]
  beast.voiceJoint = 4
  beast.voicePoint = head(0.268, 0.616)
}

export function react(a, t) {
  const { b, beast, id, phase } = a
  const [period, cue] = beast.voiceCue
  const u = t % period
  const s = (u - cue) * beast.voice[4] * cueSpeed(id, Math.floor(t / period))
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.purr[2]
  const note = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const breath = pulse(s, -0.537, 0.059, 0.223, 0.422)
  const rumble = pulse(s, 0.215, 0.401, 1.947, 2.426)
  const angle = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = (a.gaitWeight ?? (a.pace ? 1 : 0)) * (1 - (a.settle?.(t) ?? 0))
  const roll = gait * Math.sin(angle),
    rise = gait * Math.cos(2 * angle)
  // Let the upper arm slide across the rib cage under load. The pad
  // itself keeps the exact tilt and travel calculated by plantHoof.
  for (const { i, hind } of beast.feet) {
    const travel = b[i + 2].elements[12]
    b[i].elements[12] += travel * (hind ? 0.136 : 0.161)
    b[i + 1].elements[12] += 0.059 * travel
  }
  const turn =
    drift(t, id, 27, 3.312, 0.41) * ease(u, 0, 1.7) * (1 - ease(u, 22, 24.8)) +
    0.531 * (1 - ease(u, 0.42, 1.824) + ease(u, 23.21, 24.8))
  const bird = pulse(u, 2.1, 2.313, 2.788, 3.497)
  const rider = pulse(u, 6.15, 6.419, 6.679, 7.434)
  pivot(b[2], b[1], [0.394, 1.017, 0], 0.043 * roll, 0.022 * turn, 0.045 * breath - 0.021 * rise)
  pivot(
    b[3],
    b[2],
    [0.822, 0.997, 0],
    0.012 * roll,
    0.066 * turn - 0.036 * rider,
    0.039 * bird - 0.025 * rise + 0.031 * rumble
  )
  pivot(
    b[4],
    b[3],
    head(-0.204, 1.039),
    0.052 * turn - 0.051 * bird,
    0.121 * turn - 0.077 * rider,
    0.043 * note + 0.053 * bird + 0.058 * breath - 0.027 * roll
  )
  const open = 0.171 * note + 0.047 * rumble + 0.019 * breath
  pivot(b[5], b[4], head(-0.064, 0.71), -Math.sin(yaw) * open, 0, -Math.cos(yaw) * open)
  const close = 0.956 * blink(t, id + 33)
  for (const d of sides) {
    const flick = pulse((t + phase + 0.24 * d) % (5.931 + 0.49 * d), 0.18, 0.292, 0.346, 0.573)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      earRoot(d),
      d * (0.216 * flick - 0.183 * bird + 0.178 * rider),
      d * (0.308 * bird - 0.413 * rider + 0.084 * turn),
      0.163 * flick + 0.182 * rider - 0.098 * bird + 0.067 * note
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(0, eye * close, -d * 0.006 * close)
      .premultiply(b[4])
  }
}
