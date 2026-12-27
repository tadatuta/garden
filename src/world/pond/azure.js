import * as T from 'three'
import { color, fb, TAU } from '../../paint.js'
import { StrokePath } from '../../strokePath.js'
import { pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { part } from './bank.js'

const { lerp, smoothstep } = T.MathUtils

// Both valves use the same surface so the blue suture and the spots turn
// with the shell. Keep the broad, light forepart higher than the rear lip.
function valve(u, a, lift = 0) {
  const h = Math.sqrt(Math.max(0.000001, 1 - u * u))
  const y = Math.cos(a),
    z = Math.sin(a)
  const groove = y > 0 ? 0.014 * Math.exp(-78 * z * z) : 0
  return [
    0.081 + 0.621 * u,
    0.302 - 0.055 * u + h * (0.188 * y - groove) + lift * y,
    h * 0.273 * z + lift * z,
  ]
}

function shell(f, lite) {
  const rows = lite ? 20 : 34,
    sides = lite ? 28 : 52
  const blue = color(0x5288a1),
    ivory = color(0xb7c4b3),
    seam = color(0x406d86),
    rim = color(0x9ababc)
  f.oval(
    [0.114, 0.224, 0],
    [0.617, 0.127, 0.26],
    (x, y, z) => {
      const edge = smoothstep(Math.abs(z), 0.15, 0.251) * (1 - smoothstep(y, 0.225, 0.27))
      return color(0x22546f)
        .lerp(rim, edge * 0.84)
        .multiplyScalar(0.96 + 0.1 * fb(9 * x, 17 * z))
    },
    [0, 0, -0.092],
    36
  )
  rings(
    f,
    rows,
    sides,
    (j, a) => valve(-Math.cos((Math.PI * j) / (rows - 1)), a),
    (x, y, z) => {
      const cloudy = fb(5.9 * x + 4 * y, 8 * z)
      const light = smoothstep(y, 0.229, 0.46) * (1 - smoothstep(x, -0.24, 0.63))
      const dye = blue.clone().lerp(ivory, 0.13 + 0.86 * light + 0.16 * cloudy)
      const suture = (1 - smoothstep(Math.abs(z), 0.003, 0.022)) * smoothstep(y, 0.295, 0.389)
      return dye
        .lerp(seam, suture * 0.84)
        .multiplyScalar(0.97 + 0.17 * cloudy + 0.045 * fb(x * 36, z * 48))
    }
  )

  const halo = color(0xaec1b6),
    pit = color(0x3b6e85),
    pale = color(0xd3d8bf)
  // Pigment lies against the curved shell, including on the far side.
  const spots = [
    [-0.79, 0.75, 0.037],
    [-0.69, 1.1, 0.045],
    [-0.61, 0.48, 0.049],
    [-0.52, 0.86, 0.055],
    [-0.4, 1.31, 0.045],
    [-0.39, 0.31, 0.049],
    [-0.31, 0.65, 0.065],
    [-0.19, 1.1, 0.058],
    [-0.13, 0.27, 0.039],
    [-0.03, 0.63, 0.052],
    [0.09, 1.22, 0.043],
    [0.19, 0.88, 0.055],
    [0.22, 0.29, 0.031],
    [0.39, 0.46, 0.039],
    [0.48, 0.19, 0.03],
  ]
  for (const sign of [-1, 1]) {
    for (const [i, [u, a, width]] of spots.entries()) {
      const n = lite ? 8 : 12
      const shift = sign === 1 ? 0 : 0.073 * Math.sin((i + 1) * 2.45)
      rings(
        f,
        4,
        n,
        (j, angle) => {
          const r = [1, 0.78, 0.33, 0.001][j] * (1 + 0.09 * Math.sin(3 * angle + i))
          return valve(
            u + shift + sign * width * r * Math.sin(angle),
            sign * (a + 2.18 * width * r * Math.cos(angle)),
            0.0032
          )
        },
        (x, y, z, k) => {
          const position = k % n
          const ring = Math.floor(k / n)
          return [halo, pale, pit, pit][ring]
            .clone()
            .multiplyScalar(0.95 + 0.095 * Math.cos((TAU * position) / n + i))
        }
      )
    }
  }
}

function legs(f) {
  const chitin = color(0x514a36),
    horn = color(0xd2cab0)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = -0.439 + 0.131 * i
      const z = side * (0.221 + 0.061 * Math.sin((Math.PI * (i + 1)) / 9))
      const reach = 0.102 - 0.0085 * i
      const knee = [x - reach * 0.38, 0.145 - 0.004 * i, z]
      const ankle = [x - reach * 0.73, 0.039, z + side * 0.034]
      const pad = [x - reach, 0.011, z + side * 0.045]
      f.curl(
        [[x, 0.224, z - side * 0.106], knee, ankle, pad],
        [0.031, 0.026, 0.016, 0.008],
        (x, y, z) => {
          const dry = 0.5 + 0.32 * Math.sin(y * 83 + i * 0.31) + 0.21 * fb(22 * x, 18 * z)
          return chitin.clone().lerp(horn, dry)
        },
        13,
        7
      )
      f.oval(knee, [0.024, 0.022, 0.025], 0xafa88e, [], 10)
      f.oval(pad, [0.021, 0.011, 0.011], 0x68634d, [0, -side * 0.41, 0], 10)
    }
  }
}

function crest(f, d) {
  f.curl(
    [
      [0, 0, 0],
      [0.158, 0.021, d * 0.029],
      [0.34, 0.095, d * 0.052],
      [0.501, 0.244, d * 0.06],
      [0.557, 0.385, d * 0.031],
    ],
    [0.029, 0.024, 0.016, 0.007, 0.001],
    (x, y) => color(0x1d5268).lerp(color(0x6c9eac), 0.64 * smoothstep(y - x * 0.46, -0.034, 0.039)),
    24,
    7
  )
}

function plumage(f, lite, near) {
  const points = near
    ? [
        [0.424, 0.226, 0.169],
        [0.425, 0.155, 0.36],
        [0.454, 0.07, 0.537],
        [0.47, -0.152, 0.596],
        [0.514, -0.64, 0.617],
        [0.57, -1.38, 0.64],
        [0.714, -2, 0.627],
      ]
    : [
        [0.533, 0.217, 0.148],
        [0.558, 0.147, 0.331],
        [0.597, 0.053, 0.515],
        [0.623, -0.166, 0.578],
        [0.66, -0.58, 0.585],
        [0.692, -1.024, 0.593],
        [0.771, -1.5, 0.571],
      ]
  const line = new StrokePath(points.map((p) => new T.Vector3(...p)))
  const count = lite ? 27 : 50,
    sides = lite ? 8 : 14
  const rootWidth = near ? 0.067 : 0.075
  function vane(t, a, lift = 0) {
    const p = line.getPointAt(t),
      axis = line.getTangentAt(t)
    const face = new T.Vector3().crossVectors(axis, new T.Vector3(1, 0, 0)).normalize()
    const across = new T.Vector3().crossVectors(face, axis).normalize()
    const width = rootWidth * (1 - t) ** 1.33 + 0.0005
    const depth = (near ? 0.024 : 0.021) * (1 - t) ** 1.09 + 0.0005
    return p
      .addScaledVector(across, width * Math.cos(a))
      .addScaledVector(face, (depth + lift) * Math.sin(a))
      .toArray()
  }
  const ink = color(0x112a34),
    slate = color(0x315b6c),
    shaft = color(near ? 0xb5ad95 : 0x6f97a2)
  rings(
    f,
    count,
    sides,
    (j, a) => vane(j / (count - 1), a),
    (x, y, z, i) => {
      const a = (TAU * (i % sides)) / sides
      const center = Math.sin(a)
      const glint = Math.max(0, -Math.cos(a)) ** 4 * (0.57 + 0.35 * smoothstep(y, -0.8, 0.15))
      return ink
        .clone()
        .lerp(slate, 0.27 + 0.36 * center + 0.1 * fb(14 * x, 39 * y))
        .lerp(shaft, glint)
    }
  )
  if (!near) {
    for (let i = 0; i < 7; i++) {
      const t = 0.265 + 0.077 * i,
        a = Math.PI * (0.4 + 0.021 * Math.sin(i * 2.1))
      const r = 0.0097 - 0.00089 * i
      const [x, y, z] = vane(t, a, 0.0017)
      f.oval([x, y, z], [r, r * 1.16, 0.0029], i < 3 ? 0xcbd5bf : 0x93a6a0, [], 8)
    }
  }
}

function bendTail(mesh, t, near, rustle, rest) {
  const pos = mesh.geometry.attributes.position
  const sign = near ? 1 : -1
  for (let i = 0; i < pos.count; i++) {
    const offset = 3 * i
    const y = rest[offset + 1]
    const weight = smoothstep(-y, -0.02, 1.6)
    const wave = Math.sin(1.74 * t + 2.1 * y + sign * 0.34)
    pos.setXYZ(
      i,
      rest[offset] + weight * (0.037 * wave + 0.025 * sign * rustle),
      y,
      rest[offset + 2] + weight * (0.024 * Math.cos(1.37 * t + 2.7 * y + sign) + 0.041 * rustle)
    )
  }
  pos.needsUpdate = true
}

export function azure(w, root) {
  const lite = w.cpu
  const carapace = part(w, root, 'Лазурный многоногий · панцирь', (f) => {
    f.oval([0.016, 0.199, 0], [0.57, 0.094, 0.187], 0x222729, [0, 0, -0.028], 26)
    for (let i = 0; i < 8; i++) {
      f.oval(
        [-0.423 + i * 0.133, 0.174, 0],
        [0.077, 0.051, 0.145 - (0.044 * Math.abs(i - 3.5)) / 3.5],
        i % 2 ? 0x343e3c : 0x2a3435,
        [],
        14
      )
    }
    shell(f, lite)
  })
  const feet = part(w, root, 'Лазурный многоногий · лапки', legs)
  const head = part(
    w,
    carapace,
    'Лазурный многоногий · голова',
    (f) => {
      f.oval([-0.073, -0.005, 0], [0.141, 0.076, 0.107], 0x111e21, [0, 0, 0.08], 22)
      f.curl(
        [
          [-0.094, -0.017, 0],
          [-0.181, -0.027, 0.008],
          [-0.258, -0.052, 0.007],
        ],
        [0.057, 0.041, 0.002],
        0x0c161a,
        11,
        9
      )
      for (const d of [-1, 1]) {
        f.curl(
          [
            [-0.133, -0.028, d * 0.059],
            [-0.198, -0.059, d * 0.043],
            [-0.251, -0.06, d * 0.022],
          ],
          [0.02, 0.011, 0.002],
          0x151b18,
          8,
          6
        )
        f.oval([-0.128, 0.015, d * 0.087], [0.029, 0.023, 0.016], 0x070f16, [], 14)
        f.oval([-0.139, 0.023, d * 0.101], [0.007, 0.006, 0.004], 0xc9d1bc, [], 8)
      }
    },
    -0.475,
    0.227
  )
  const feelers = [-1, 1].map((d) =>
    part(
      w,
      head,
      'Лазурный многоногий · усик',
      (f) => {
        f.curl(
          [
            [0, 0, 0],
            [0.027, 0.078, d * 0.038],
            [0.077, 0.159, d * 0.077],
            [0.171, 0.229, d * 0.088],
            [0.278, 0.269, d * 0.058],
          ],
          [0.017, 0.011, 0.007, 0.0045, 0.001],
          (x, y) => color(0x816e4f).lerp(color(0xe1d2ad), smoothstep(y, -0.01, 0.2)),
          18,
          6
        )
      },
      -0.11,
      0.053,
      d * 0.047
    )
  )
  const quills = [-1, 1].map((d) =>
    part(
      w,
      carapace,
      'Лазурный многоногий · спинной шип',
      (f) => crest(f, d),
      d === 1 ? 0.339 : 0.286,
      d === 1 ? 0.374 : 0.419,
      d * 0.154
    )
  )
  const tails = [true, false].map((near) => {
    const mesh = part(w, root, 'Лазурный многоногий · рулевое перо', (f) => plumage(f, lite, near))
    const pos = mesh.geometry.attributes.position
    pos.setUsage(T.DynamicDrawUsage)
    return { mesh, near, rest: pos.array.slice() }
  })
  const position = feet.geometry.attributes.position
  const standing = position.array.slice()
  position.setUsage(T.DynamicDrawUsage)
  let previous = 0
  w.animate.push((t) => {
    const phase = t % 16.7,
      rustle = pulse(phase, 5.13, 5.4, 5.62, 6.1),
      breath = 0.0055 * Math.sin(t * 3.42) + 0.006 * rustle
    carapace.position.y = breath
    head.rotation.z = 0.064 * Math.sin(1.32 * t) + 0.079 * rustle
    head.rotation.y = 0.07 * Math.sin(0.77 * t + 0.5)
    for (const [i, feeler] of feelers.entries()) {
      const d = 2 * i - 1
      feeler.rotation.y = d * (0.085 * Math.sin(3.4 * t + i * 1.31) + 0.14 * rustle)
      feeler.rotation.z = 0.066 * Math.sin(2.3 * t + i * 1.61) + 0.1 * rustle
      quills[i].rotation.z = 0.025 * Math.sin(2.86 * t + i) + 0.044 * rustle
    }
    for (let i = 0; i < position.count; i++) {
      const k = i * 3
      const x = standing[k],
        y = standing[k + 1],
        z = standing[k + 2]
      const ankle = smoothstep(y, 0.036, 0.185)
      const ripple = rustle * Math.sin(14 * phase - 14 * x) * ankle * (1 - ankle)
      position.setXYZ(i, x + 0.026 * ripple, y + ankle * breath, z + 0.026 * ripple * Math.sign(z))
    }
    position.needsUpdate = true
    for (const { mesh, near, rest } of tails) bendTail(mesh, t, near, rustle, rest)
    if (previous < 5.31 && phase >= 5.31 && phase < 5.49) w.cue?.('bristle', carapace)
    previous = phase
  })
}
