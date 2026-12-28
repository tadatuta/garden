import * as T from 'three'
import { Forms } from '../../forms.js'
import { X, Z } from '../map.js'
import { terrainY } from '../grove.js'
import { pulse } from '../rig.js'

const ink = 0x171922,
  straw = 0xe7d994
export function part(w, root, name, draw, x = 0, y = 0, z = 0) {
  const f = new Forms()
  draw(f)
  const o = f.mesh(w.paint)
  o.name = name
  o.position.set(x, y, z)
  root.add(o)
  return o
}

// Fit the pads to the same triangles as the walker. Keep the correction
// below the ankle so the upper leg still joins the fixed chest.
function fitToes(w, mesh) {
  mesh.updateWorldMatrix(true, false)
  const point = new T.Vector3()
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y > 0.085) continue
    point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld)
    const dy =
      (terrainY(w.ground, point.x, point.z) - mesh.matrixWorld.elements[13]) / mesh.parent.scale.y
    p.setY(i, y + (dy - 0.006) * (1 - T.MathUtils.smoothstep(y, 0.016, 0.085)))
  }
  mesh.geometry.computeVertexNormals()
}

// The lowest two birds hang head upwards in the vine. Give them
// separate twigs which continue from the trunk through the clasping toes.
export function vineBirds(w, tree, axis) {
  for (const [i, h, x, z, coat, tail] of [
    [0, 6.1, -1.42, 1.04, 0x173540, 0xe3dba8],
    [1, 7.25, -1.98, 0.51, 0x693822, 0x9e7134],
    [2, 8.8, -1.64, 1.32, 0x184458, 0xd5ad59],
  ]) {
    const end = [x, h, z]
    part(w, tree, 'Усик лозы', (f) => {
      f.curl(
        [
          axis(h - 0.77),
          [x * 0.6, h - 0.68, z * 0.71],
          end,
          [x - 0.14, h + 0.28, z + 0.18],
          [x - 0.04, h + 0.39, z + 0.24],
        ],
        [0.058, 0.038, 0.024, 0.017, 0.002],
        0x79732b,
        23,
        6
      )
    })
    smallBird(
      w,
      tree,
      'Птица на лозе ' + (i + 1),
      i,
      end,
      i === 1 ? -0.67 : 0.91,
      i === 1 ? 0.74 : 1,
      coat,
      tail
    )
  }
}
export function smallBird(w, root, name, i, at, tilt, size, coat, tail, shift = 0) {
  const perched = i < 3
  const bird = new T.Group()
  root.add(bird)
  bird.position.set(...at)
  bird.scale.setScalar(size)
  bird.rotation.y = [-0.18, 3.03, -0.36, 0.22, 2.96, -1.46, 1.89][i]
  const body = part(
    w,
    bird,
    name,
    (f) => {
      f.oval([0, 0, 0], [0.246, 0.122, 0.109], coat, [], 15)
      f.oval(
        [0.079, -0.04, 0],
        [0.142, 0.092, 0.096],
        i === 4 ? 0xead593 : perched ? 0xb5943a : 0x33332b,
        [],
        12
      )
      for (const d of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          const a = 0.12 * k
          f.oval(
            [-0.068 - a * 0.12, 0.057 - a * 0.122, d * (0.081 + 0.034 * Math.sin(k * 0.55))],
            [0.217 - 0.014 * k, 0.034, 0.024],
            k === 1 && i !== 3 ? tail : coat,
            [0, d * 0.09, 0.07 + 0.07 * k],
            9
          )
        }
        f.curl(
          [
            [-0.128, 0.024, d * 0.018],
            [-0.32, 0.005, d * 0.033],
            [-(perched ? 0.69 : 0.47), 0.012, d * 0.059],
          ],
          [0.032, 0.024, 0.003],
          tail,
          12,
          6
        )
      }
    },
    0,
    i === 6 ? 0.408 : 0.255
  )
  body.rotation.z = tilt
  // Leg ends are measured in the perch frame. The body stays fixed.
  const legs = part(w, bird, 'Лапки · ' + name, (f) => {
    for (const d of [-1, 1]) {
      const foot = [0, 0.016, d * 0.051]
      f.curl(
        [
          [-0.044, i === 6 ? 0.375 : 0.215, d * 0.041],
          [-0.065, i === 6 ? 0.195 : 0.133, d * 0.056],
          foot,
        ],
        [0.022, 0.014, 0.011],
        perched ? 0xbe9539 : ink,
        10,
        6
      )
      for (const k of [-1, 0, 1])
        f.curl(
          [
            foot,
            [0.039, 0.019, d * 0.051 + k * 0.014],
            [k === 0 ? -0.049 : 0.069, perched ? -0.018 : 0.008, d * 0.051 + k * 0.031],
          ],
          [0.009, 0.006, 0.001],
          perched ? 0xcfa641 : ink,
          7,
          5
        )
    }
  })
  if (!perched) fitToes(w, legs)
  const head = part(
    w,
    body,
    'Голова · ' + name,
    (f) => {
      f.oval([0.04, 0, 0], [0.108, 0.099, 0.094], coat, [], 16)
      if (i === 6 || i === 5)
        for (let j = -5; j <= 5; j++) {
          const spread = j * 0.022
          f.curl(
            [
              [0, 0.071, 0],
              [-0.04, 0.144, spread * 0.45],
              [-0.13, i === 6 ? 0.36 : 0.19, spread],
            ],
            [0.014, 0.009, 0.001],
            i === 6 ? 0xeee3b8 : 0x514b37,
            8,
            5
          )
        }
      f.rod([0.12, 0, 0], [i === 5 ? 0.41 : 0.29, 0.013, 0], 0.037, 0.001, ink, 9)
      for (const d of [-1, 1]) {
        f.oval([0.08, 0.024, d * 0.084], [0.019, 0.019, 0.01], ink, [], 9)
        f.oval([0.084, 0.03, d * 0.093], [0.006, 0.006, 0.004], straw, [], 6)
      }
    },
    0.16,
    0.062
  )
  const jaw = part(
    w,
    head,
    'Клюв · ' + name,
    (f) => f.rod([0, 0, 0], [i === 5 ? 0.279 : 0.15, 0.008, 0], 0.019, 0.001, ink, 7),
    0.124,
    -0.021
  )
  const period = 14.73 + i * 1.13 + shift
  let last = 0
  w.animate.push((t) => {
    const s = (t + period - 2.18 - shift - i * 1.46) % period
    const call = pulse(s, 0, 0.11, 0.29, 0.47) + 0.7 * pulse(s, 0.47, 0.56, 0.63, 0.8)
    head.rotation.y = 0.27 * Math.sin(1.86 * t + i * 4.1 + shift)
    head.rotation.z = 0.12 * Math.sin(t * 2.32 + i + shift) + 0.16 * call
    jaw.rotation.z = -0.35 * call
    if (s < last && s < 0.26) w.cue?.(i === 3 ? 'croakBill' : 'vineCall', jaw)
    last = s
  })
}

export function ground(w, u, v) {
  const x = X(u),
    z = Z(v)
  return [x, terrainY(w.ground, x, z), z]
}

// The black dots under the blue fork resolve into three separate animals.
// The two further down the bank show only a head and a pair of bent limbs.
export function bank(w) {
  // A dark recess cut into the ochre bank to the left of the grazer.
  const [x, y, z] = ground(w, 386, 799)
  part(
    w,
    w.scene,
    'Нора под дёрном',
    (f) => {
      f.oval([0, -0.035, 0], [0.76, 0.49, 0.45], 0x80562c, [0, 0, -0.13], 22)
      f.oval([-0.09, 0.086, 0.382], [0.217, 0.196, 0.084], 0x201916, [0.26], 18)
      f.oval([-0.098, 0.079, 0.435], [0.162, 0.156, 0.041], 0x0f0e0c, [0.22], 14)
      f.oval([0.05, 0.337, -0.045], [0.726, 0.168, 0.42], 0x76742b, [0, 0, -0.12], 18)
      for (let i = 0; i < 27; i++) {
        const u = Math.cos(i * 2.4) * 0.59
        const h = 0.41 - 0.14 * u
        f.curl(
          [
            [u, h, 0.146],
            [u + 0.022, h + 0.093, 0.153],
            [u + 0.083, h + 0.115 + 0.064 * Math.sin(i * 3.1), 0.183],
          ],
          [0.012, 0.019, 0.001],
          i % 2 ? 0x50541c : 0xa39a39,
          6,
          4
        )
      }
    },
    x,
    y,
    z
  ).scale.setScalar(0.63)
  w.block?.(x, z, 0.37)
  for (const [i, name, u, v, s, coat, tail] of [
    [3, 'Ворон под норой', 405, 838, 1.46, 0x141314, ink],
    [4, 'Золотая грудка', 304, 899, 1.37, 0x2a2823, 0x983a26],
    [5, 'Птица анфас', 315, 856, 1.46, 0x494644, ink],
    [6, 'Белый хохол', 216, 987, 1.52, 0xb0af9e, 0x943923],
  ])
    smallBird(w, w.scene, name, i, ground(w, u, v), i === 6 ? 0.66 : 0.21, s, coat, tail)
  for (const [i, u, v, yaw, size] of [
    [0, 356, 897, -1.1, 1],
    [1, 364, 893, 2.8, 0.9],
    [2, 371, 898, 0.32, 1.12],
    [3, 346, 914, 1, 1.32],
    [4, 367, 918, -2.1, 0.89],
    [5, 57, 986, 2.87, 1.14],
  ]) {
    const root = new T.Group()
    w.scene.add(root)
    root.name = 'Лягушка на кромке ' + (i + 1)
    root.position.set(...ground(w, u, v))
    root.rotation.y = yaw
    root.scale.setScalar(size)
    const brown = i % 2 ? 0x3f3926 : 0x2b2b1e
    const pads = part(w, root, 'Перепонки', (f) => {
      f.oval([0, 0.078, 0], [0.153, 0.083, 0.098], brown, [], 14)
      f.oval([0.118, 0.113, 0], [0.093, 0.069, 0.103], brown, [], 13)
      for (const d of [-1, 1]) {
        f.oval([0.138, 0.163, d * 0.066], [0.03, 0.029, 0.026], 0x8a733d, [], 10)
        f.oval([0.156, 0.168, d * 0.079], [0.017, 0.01, 0.015], ink, [], 8)
        for (const k of [-1, 1]) {
          const toe = [0.146 * k, 0.019, d * 0.182]
          f.curl(
            [[k * 0.07, 0.082, d * 0.06], [0.045, 0.062, d * 0.13], [-0.057, 0.033, d * 0.165], toe],
            [0.039, 0.033, 0.022, 0.01],
            brown,
            13,
            6
          )
          for (let j = -1; j <= 1; j++)
            f.rod(toe, [k * 0.213, 0.009, d * 0.187 + j * 0.044], 0.009, 0.002, brown, 5)
        }
      }
    })
    fitToes(w, pads)
    const throat = part(
      w,
      root,
      'Горло · ' + root.name,
      (f) => f.oval([0, 0, 0], [0.064, 0.046, 0.077], i === 1 ? straw : 0x87805a, [], 12),
      0.145,
      0.071
    )
    let previous = Infinity
    w.animate.push((t) => {
      const s = (t + 3.29 * i) % (12.7 + 0.83 * i)
      throat.scale.y = 1 + 0.35 * pulse(s, 1, 1.62, 1.78, 2.21)
      if (previous < 1.62 && s >= 1.62 && s < 1.91) w.cue?.(i % 2 ? 'toad' : 'gulp', throat)
      previous = s
    })
  }
}

// Two long bodies below the crossed bills. The dark reflection does
// not establish a species. Only the exposed profiles are unambiguous.
export function blackPool(w) {
  for (const [i, name, u, v, yaw] of [
    [0, 'Панцирь под клювом', 261, 931, -0.34],
    [1, 'Две ложки', 291, 928, 2.54],
    [2, 'Гребешок в чёрной воде', 397, 969, 0.16],
    [3, 'Поднятые лапки', 232, 936, 1.32],
  ]) {
    const root = new T.Group()
    root.name = name
    root.position.set(X(u), 0, Z(v))
    root.rotation.y = yaw
    root.scale.setScalar([1.21, 1.02, 0.69, 0.64][i])
    w.scene.add(root)
    const armor = i === 0,
      toes = i === 3
    const shell = part(w, root, 'Спина · ' + name, (f) => {
      f.oval([-0.36, -0.113, 0], [0.64, 0.154, 0.196], 0x252625, [0, 0, 0.09], 14)
      if (armor) {
        for (let k = 0; k < 6; k++) {
          const r = 0.202 - 0.013 * k
          f.oval(
            [0.043 * k, 0.026 + 0.088 * k, 0],
            [r, 0.133, r * 0.85],
            k % 2 ? 0x4d4432 : 0x313330,
            [0, 0, -0.39],
            15
          )
          f.ring(
            [0.043 * k, 0.063 + 0.088 * k, 0],
            r * 0.91,
            0.013,
            0x877150,
            [Math.PI / 2, 0, -0.39],
            18
          )
        }
      } else
        f.curl(
          [
            [-0.234, -0.085, 0],
            [0.023, 0.043, 0],
            [0.153, 0.31, 0],
            [0.193, 0.507, 0],
          ],
          [0.18, 0.143, 0.086, 0.102],
          ink,
          16,
          9
        )
      for (const d of [-1, 1]) {
        f.curl(
          [
            [-0.772, -0.15, 0],
            [-1.072, -0.173, d * 0.098],
            [-1.234, -0.092, d * 0.204],
          ],
          [0.091, 0.052, 0.001],
          0x181c1b,
          9,
          7
        )
        if (toes) {
          f.curl(
            [
              [0.041, 0.167, 0],
              [0.091, 0.23, 0.228 * d],
              [0.097, 0.494, 0.332 * d],
            ],
            [0.062, 0.046, 0.024],
            ink,
            12,
            7
          )
          for (let j = -1; j <= 1; j++)
            f.rod(
              [0.097, 0.489, 0.332 * d],
              [0.077 + 0.053 * j, 0.617, 0.36 * d + 0.052 * j],
              0.022,
              0.002,
              ink,
              6
            )
        }
      }
    })
    const head = part(
      w,
      shell,
      'Голова · ' + name,
      (f) => {
        f.oval([0.035, 0, 0], [0.161, 0.128, 0.127], armor ? 0x302925 : ink, [], 17)
        for (const d of [-1, 1]) {
          f.oval([0.099, 0.029, 0.107 * d], [0.025, 0.023, 0.022], straw, [], 8)
          f.oval([0.111, 0.031, 0.117 * d], [0.014, 0.015, 0.014], ink, [], 8)
          if (armor) {
            f.curl(
              [
                [0, 0.067, d * 0.058],
                [0.014, 0.181, d * 0.078],
                [0.053, 0.293, d * 0.103],
              ],
              [0.046, 0.027, 0.001],
              0x1d1b14,
              10,
              8
            )
            f.curl(
              [
                [0.127, 0, d * 0.063],
                [0.217, -0.048, d * 0.057],
                [0.248, -0.145, d * 0.032],
              ],
              [0.051, 0.03, 0.003],
              0x493525,
              10,
              7
            )
          } else if (i === 1) {
            const y = 0.149 + d * 0.095
            f.curl(
              [
                [0.137, 0, 0],
                [0.287, y * 0.5, 0],
                [0.463, y, 0],
                [0.576, y * 1.32, 0],
              ],
              [0.033, 0.014, 0.039, 0.002],
              d > 0 ? 0xe4cca0 : 0x555044,
              15,
              7
            )
          }
        }
        if (i === 2) {
          for (let k = -2; k <= 2; k++)
            f.curl(
              [
                [0, 0.091, 0],
                [-0.059, 0.154, k * 0.024],
                [-0.129 + 0.04 * k, 0.293, k * 0.048],
              ],
              [0.029, 0.022, 0.001],
              0xf2dc9e,
              10,
              6
            )
          f.rod([0.108, 0, 0], [0.298, -0.075, 0], 0.047, 0.003, 0xede1b7, 9)
        }
      },
      0.214,
      armor ? 0.529 : 0.477
    )
    const ring = new T.Mesh(
      new T.RingGeometry(0.937, 1, 36),
      new T.MeshBasicMaterial({ color: 0xadbc9e, transparent: true, depthWrite: false })
    )
    root.add(ring)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(0, 0.019, 0)
    let last = 0
    w.animate.push((t, eye) => {
      const s = (t + i * 1.72) % (6.79 + i * 0.71)
      const dip = pulse(s, 0.33, 1.18, 1.29, 2.69)
      shell.position.y = 0.014 * Math.sin(s * 2.5) * pulse(s, 2.7, 3.5, 5.26, 6.4) - 0.077 * dip
      head.rotation.y = 0.27 * Math.sin(1.24 * t + i)
      head.rotation.z = -0.27 * dip
      const wave = T.MathUtils.clamp((s - 0.79) / 1.18, 0, 1)
      ring.visible = wave > 0 && wave < 1
      ring.scale.setScalar(0.194 + 0.48 * wave)
      ring.material.opacity = 0.46 * (1 - wave) ** 2
      if (last < 0.79 && s >= 0.79 && s < 1.08 && eye?.distanceToSquared(root.position) < 25)
        w.pitSound?.(root.position.x, root.position.z, 'fin')
      last = s
    })
  }
}
