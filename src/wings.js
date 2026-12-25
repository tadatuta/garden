import * as T from 'three'
import { Forms, radial } from './forms.js'
import { height, blade } from './land.js'
import { airFish, finch, lilies } from './life.js'
import { sweep } from './world/sculpt.js'
import { TAU, color } from './paint.js'

const rose = 0xe8817b,
  blush = 0xffc9ad,
  red = 0xc15959,
  ivory = 0xf3dfb6,
  black = 0x17141a,
  gold = 0xdd9c39
const zero = [0, 0, 0]
export function owl(f, x, y, z, s) {
  const p = (a, b, c) => [x + a * s, y + b * s, z + c * s]
  const oval = (a, b, c, w, h, d, t, angle = 0) =>
    f.oval(p(a, b, c), [w * s, h * s, d * s], t, [0, 0, angle])
  oval(0, 0, 0, 0.59, 0.9, 0.5, 0x927a56)
  oval(0, -0.01, 0.21, 0.464, 0.7, 0.36, 0xbb9d70)
  oval(0, 0.68, 0, 0.719, 0.605, 0.57, 0x6e553b)
  for (const i of [-1, 1]) {
    oval(0.47 * i, 0.99, 0, 0.143, 0.459, 0.156, 0x604a33, -i * 0.54)
    oval(0.485 * i, -0.01, 0.065, 0.231, 0.77, 0.384, 0x6c5439, 0.11 * i)
    oval(0.277 * i, 0.71, 0.463, 0.309, 0.314, 0.14, 0xe0c89a)
    oval(0.277 * i, 0.71, 0.594, 0.185, 0.187, 0.055, gold)
    oval(0.277 * i, 0.71, 0.648, 0.128, 0.14, 0.054, black)
    oval(0.277 * i + 0.039, 0.765, 0.69, 0.043, 0.043, 0.014, ivory)
    oval(0.245 * i, -0.789, 0.223, 0.166, 0.092, 0.16, gold)
  }
  f.rod(p(0, 0.659, 0.58), p(0, 0.29, 0.68), s * 0.116, 0.001, 0xda853a)
}
export function spring(world) {
  const { scene, paint, r, block } = world
  const f = new Forms()
  for (let i = 0; i < 98; i++) {
    const a = r(0, TAU),
      d = r(0, 5),
      w = r(0.18, 1.15)
    f.oval(
      [Math.sin(a) * d, 0.16 + (5 - d) * 0.19, Math.cos(a) * d],
      [w, w * 0.85, w],
      i % 3 ? 0x304656 : 0x253244,
      [0, a, 0.28],
      7
    )
  }
  f.oval([0, 3.79, 0], [2.57, 2.6, 2.57], rose, [], 36)
  f.oval([0, 3.91, 2.429], [0.916, 0.92, 0.093], black, [], 24)
  f.ring([0, 3.91, 2.473], 0.905, 0.063, red, [0, 0, 0])
  owl(f, 0, 3.65, 2.569, 0.64)
  f.lathe(
    zero,
    [
      [0, 5.57],
      [3.82, 5.9],
      [3.99, 6.05],
      [3.97, 6.25],
      [1.56, 6.42],
      [1.03, 7.1],
      [0.55, 10],
      [0.45, 16.75],
      [0.01, 23.57],
    ],
    rose,
    36
  )
  radial(10, (x, z, a, i) => {
    const p = (d, h) => [x * d, h, z * d]
    f.curl(
      [p(3.91, 6.08), p(3.16, 6.9), p(2.48, 8.62), p(2.58, 10.07)],
      [0.36, 0.42, 0.153, 0.013],
      blush,
      14
    )
    f.curl(
      [p(2.51, 8.93), p(1.34, 11), p(0.91, 14.71), p(0.71, 15.99)],
      [0.34, 0.23, 0.101, 0.029],
      i % 2 ? rose : blush,
      22
    )
    f.curl(
      [p(0.12, 10.43), p(1.88, 12.89), p(1.47, 15.82), p(0.26, 18.42)],
      [0.129, 0.172, 0.113, 0.03],
      red
    )
    f.oval(p(2.52, 10.12), [0.16, 0.32, 0.16], gold)
    f.oval(p(1.45, 15.69), [0.173, 0.22, 0.173], blush)
    f.curl([p(0.28, 16), p(1.073, 17.55), p(1.53, 18.02)], [0.191, 0.131, 0.011], rose)
    f.curl([p(1.82, 5.26), p(3.06, 4.74), p(3.97, 4.96), p(4.31, 5.72)], [0.15, 0.14, 0.084, 0.016], red)
    if (i % 3 === 1)
      f.curl([p(3.86, 6.12), p(4.41, 5.78), p(4.83, 4), p(5.29, 0)], [0.128, 0.111, 0.16, 0.25], 0xb8dae1)
  })
  for (const [h, r] of [
    [5.94, 4],
    [6.38, 2.72],
    [10.7, 1.86],
    [15.23, 1.63],
    [18.21, 0.65],
    [21.51, 0.29],
  ])
    f.ring([0, h, 0], r, 0.066, blush)
  const mesh = f.mesh(paint)
  mesh.position.z = -10
  scene.add(mesh)
  block(0, -10, 3.2)
}
export function giraffe(world, x, z, s) {
  const f = new Forms(),
    coat = 0xeeca81
  // Broken patches are painted on the hide and continue over the
  // crest and belly. No separate discs above the turning neck.
  const patch = (x, y, z) => {
    const a = 4 * (x + 0.527 * z) + 0.23 * Math.cos(4 * y),
      b = y * 3.4 + 0.84 * z + 0.22 * Math.sin(7 * x)
    let near = 4,
      next = 4
    for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++)
      for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
        const d =
          (a - i - 0.3 * Math.sin(i * 89 + j * 23)) ** 2 +
          (b - j - 0.351 * Math.cos(i * 43 - j * 27)) ** 2
        if (d < near) {
          next = near
          near = d
        } else if (d < next) next = d
      }
    return color(coat).lerp(color(0x924e27), T.MathUtils.smoothstep(next - near, 0.018, 0.29) * 0.77)
  }
  f.oval([0, 2.72, 0], [1.51, 0.9, 0.666], patch, [0, 0, 0.16], 108)
  f.curl(
    [
      [0.789, 2.8, 0],
      [1.44, 3.55, 0],
      [2.02, 5.42, 0],
      [2.21, 6.32, 0],
    ],
    [0.581, 0.498, 0.339, 0.203],
    patch,
    132,
    71
  )
  for (let n = 0; n < 31; n++) {
    const t = n / 30,
      u = 1.076 + 0.949 * t,
      h = 3.38 + 2.734 * t
    f.curl(
      [
        [u + 0.136, h, 0],
        [u - 0.046, h + 0.084, 0],
        [u - 0.133, h + 0.071, 0.039 * Math.sin(n)],
      ],
      [0.062, 0.053, 0.006],
      n % 2 ? 0x67391f : 0x915328,
      9,
      6
    )
  }
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      const p = (u, h) => [u * i, h, 0.402 * j]
      sweep(
        f,
        [
          [0.83, 3.119, 0.141],
          [0.933, 2.731, 0.33],
          [0.953, 2.244, 0.258],
          [0.889, 1.797, 0.176],
          [1.06, 1.47, 0.11],
          [1.079, 1.389, 0.135],
          [1.071, 1.288, 0.113],
          [1.014, 0.49, 0.078],
          [1.026, 0.236, 0.097],
          [1.073, 0.11, 0.076],
        ].map(([u, h, r]) => [...p(u, h), r, r * 0.88]),
        (x, y, z) => (y > 1.58 ? patch(x, y, z) : color(coat)),
        18
      )
      f.oval(p(1.083, 0.068), [0.159, 0.108, 0.128], black, [], 17)
    }
  }
  f.curl(
    [
      [-1.22, 2.96, 0],
      [-1.63, 2.311, 0],
      [-1.706, 1.243, 0.08],
    ],
    [0.061, 0.054, 0.026],
    coat
  )
  f.oval([-1.717, 1.16, 0.086], [0.077, 0.244, 0.095], black)
  const group = new T.Group(),
    skull = new Forms()
  skull.oval([0.25, 0, 0], [0.66, 0.319, 0.31], coat, [0, 0, -0.23])
  skull.oval([0.75, -0.15, 0], [0.31, 0.212, 0.29], 0xad7543)
  for (const i of [-1, 1]) {
    skull.rod([0, 0.1, i * 0.15], [-0.04, 0.451, i * 0.17], 0.069, 0.046, coat)
    skull.oval([-0.04, 0.48, i * 0.17], [0.086, 0.091, 0.084], 0x4f3423)
    skull.oval([-0.19, 0.14, i * 0.252], [0.212, 0.147, 0.076], coat, [0, i * 0.641, -0.59])
    skull.oval([0.893, -0.079, i * 0.224], [0.091, 0.044, 0.024], black, [0, i * 0.48, -0.4], 15)
    skull.curl(
      [
        [0.519, -0.231, 0.209 * i],
        [0.781, -0.227, 0.275 * i],
        [1.028, -0.216, 0.106 * i],
      ],
      [0.006, 0.014, 0.006],
      black,
      17,
      6
    )
    skull.oval([0.286, 0.066, i * 0.346], [0.02, 0.02, 0.013], ivory)
    skull.oval([0.273, 0.043, i * 0.308], [0.075, 0.089, 0.041], black)
  }
  const head = skull.mesh(world.paint)
  head.position.set(2.15, 6.21, 0)
  group.position.set(x, height(x, z), z)
  group.scale.setScalar(s)
  group.rotation.y = 2.52
  group.add(f.mesh(world.paint), head)
  world.scene.add(group)
  world.block(x, z, 1.15 * s)
  world.animate.push((t) => {
    head.rotation.y = Math.sin(t * 0.633) * 0.54
    head.rotation.z = 0.12 * Math.cos(t * 1.13)
  })
}
export function paradise(world) {
  spring(world)
  giraffe(world, 10, 3.7, 1.31)
  giraffe(world, 13, 1.1, 0.84)
  finch(world, -7.1, 11, 1.32, -0.39)
  airFish(world, 0.64, 0.66)
  lilies(world)
  const f = new Forms()
  for (const [x, z, s] of [
    [-16, -8, 1.6],
    [18, 18, 1.31],
    [-6, -26, 1],
    [6, 24, 1.1],
  ]) {
    const y = height(x, z)
    f.curl(
      [
        [x, y - 0.57, z],
        [x + 0.27, y + 2 * s, z],
        [x, y + 4 * s, z],
      ],
      [s * 0.41, s * 0.36, s * 0.47],
      0x836032,
      14,
      11
    )
    radial(20, (dx, dz, a, i) => {
      blade(
        f,
        x,
        y + 4 * s,
        z,
        a,
        world.r(-0.93, 2.53) * s,
        s * 0.5,
        world.r(1.31, 2.7) * s,
        i % 2 ? 0x637633 : 0xabb949,
        0.055
      )
      if (i % 2 === 0)
        f.oval([x + dx * s * 0.57, y + s * 3.86, z + dz * s * 0.57], [0.3, 0.43, 0.29], gold)
    })
    world.block(x, z, 0.46 * s)
  }
  world.scene.add(f.mesh(world.paint))
}

export function treeMan(world) {
  const f = new Forms(),
    ash = 0xc4ae8f
  for (const i of [-1, 1]) {
    const p = (x, y, z = 0) => [i * x, y, z]
    f.curl(
      [p(4, 0), p(3.37, 4), p(3.77, 6), p(3.16, 9), p(2.95, 12)],
      [0.57, 0.83, 0.56, 0.48, 0.1],
      ivory,
      24,
      14
    )
    f.oval(p(4, 0.12), [2.51, 0.55, 1.28], 0x533726, [0, 0.25 * i, 0])
    for (let k = 0; k < 4; k++) {
      f.curl(
        [p(3.67, k + 3), p(4.82, k + 3.26), p(5.53, k + 3.94), p(6.37, k + 4.1)],
        [0.193, 0.152, 0.083, 0.001],
        ash
      )
    }
  }
  f.oval([0, 8.12, 0], [4.3, 3.44, 3.48], ivory, [0, 0, -0.15], 35)
  f.oval([-0.8, 7.87, 2.52], [3.41, 2.33, 0.959], 0x291e1d, [0, 0, -0.06], 29)
  f.box([-0.72, 6.19, 3.12], [5.11, 0.16, 1.13], 0x86502b)
  for (let j = 0; j < 7; j++) {
    const x = -2.47 + j * 0.59
    f.rod([x, 6.24, 3.24], [x, 6.98, 3.24], 0.072, 0.057, gold)
    f.oval([x, 7.13, 3.24], [0.067, 0.164, 0.064], 0xff8c24)
  }
  // Porcelain face under the disc, turned to one side of the hollow trunk.
  f.oval([2.89, 9.7, 2.09], [1.56, 2.21, 1.51], ash, [0, 0, -0.22], 24)
  f.oval([3.3, 9.61, 2.91], [1.393, 1.852, 1.327], ivory, [0, 0, -0.22], 26)
  for (const i of [-1, 1]) {
    f.oval([3.38 + i * 0.51, 9.95, 4.105], [0.31, 0.139, 0.08], 0x5d4339, [0, 0, 0.11])
    f.oval([3.38 + i * 0.51, 9.94, 4.16], [0.229, 0.084, 0.056], ivory)
    f.oval([3.29 + i * 0.51, 9.94, 4.2], [0.086, 0.09, 0.05], black)
    f.oval([3.34 + i * 0.51, 10.19, 4.11], [0.297, 0.072, 0.051], 0x4b3126, [0, 0, -i * 0.2])
  }
  f.oval([3.28, 9.64, 4.17], [0.183, 0.53, 0.31], ash)
  f.oval([3.25, 8.96, 4.124], [0.391, 0.062, 0.06], 0x74382c)
  f.rod([1, 11.39, 0], [1, 11.72, 0], 6.61, 6.51, ivory, 48)
  f.ring([1, 11.7, 0], 6.55, 0.091, gold)
  f.oval([1, 13.49, 0], [1.754, 2.31, 1.74], rose, [0, 0, 0.24])
  f.curl(
    [
      [1.76, 14.72, 0],
      [1.04, 16.66, 0],
      [-0.217, 17.44, 0],
      [-1.85, 15.782, 0.112],
    ],
    [0.81, 0.54, 0.171, 0.117],
    rose
  )
  f.rod([-1.73, 15.84, 0.12], [-3.58, 11.39, 3.37], 0.171, 0.441, 0x68452c)
  const body = f.mesh(world.paint)
  body.position.z = -9
  world.scene.add(body)
  for (const i of [-1, 1]) world.block(4 * i, -9, 1.46)
}
export function harp(world, x, z, s) {
  const f = new Forms()
  f.curl(
    [
      [-2, 0, 0],
      [-2.316, 3, 0],
      [-2.138, 8, 0],
      [-0.44, 7.85, 0],
      [1.96, 9.2, 0],
      [2.68, 9.71, 0],
    ],
    [0.45, 0.39, 0.286, 0.25, 0.26, 0.037],
    gold,
    34,
    10
  )
  f.curl(
    [
      [-2, 0, 0],
      [0.242, 1.974, 0],
      [2.46, 8.96, 0],
    ],
    [0.871, 0.602, 0.241],
    0x99571f,
    22,
    10
  )
  for (let i = 0; i < 18; i++) {
    const dx = -1.9 + i * 0.22
    f.rod(
      [dx, 0.11 + i * 0.224 + Math.max(0, i - 9) * 0.431, 0],
      [dx, 7.84 + Math.max(0, i - 7) * 0.12, 0],
      0.02,
      0.02,
      ivory,
      5
    )
  }
  const mesh = f.mesh(world.paint)
  mesh.position.set(x, height(x, z), z)
  mesh.scale.setScalar(s)
  mesh.rotation.y = 0.35
  world.scene.add(mesh)
  world.block(x, z, 1.84 * s)
}
function fires(world) {
  const { scene, r } = world
  const f = new Forms(),
    fire = new Forms(),
    plumes = []
  radial(42, (x, z, a, i) => {
    const d = r(32, 48),
      h = r(5, 21)
    f.box([x * d, h / 2 - 1, z * d], [5, h, 4], i % 2 ? 0x27232a : 0x321e14, [0, a, 0])
    f.rod([x * d, h - 1, z * d], [x * d, h + r(2, 10), z * d], 3.441, 0.047, black, 4)
    for (let j = 0; j < 6; j++) {
      f.box([x * (d - 2.08), (h * j) / 7, z * (d - 2.08)], [0.361, 1, 0.08], 0xff9534, [0, a, 0])
    }
    if (i % 2) plumes.push([x * d, h - 1, z * d])
  })
  for (const [x, z] of [
    [-9, 3],
    [11, 12],
    [1, -13],
    [-17, -16],
    [21, 0],
    [-3, 26],
    [14, -15],
  ])
    plumes.push([x, 0.35, z])
  for (const [x, y, z] of plumes) {
    for (let j = 0; j < 8; j++) {
      const h = r(1, 7),
        dx = x + r(-1.61, 1.61),
        dz = z + r(-1.23, 1.23)
      fire.curl(
        [
          [dx, y - 0.7, dz],
          [dx + 0.443, y + h * 0.61, dz],
          [dx - 0.41, y + h, dz],
        ],
        [0.62, 0.264, 0.002],
        j % 2 ? 0xff5a0c : 0xffad32,
        7,
        5,
        0.16
      )
    }
  }
  const glow = new T.ShaderMaterial({
    uniforms: world.uniforms,
    vertexColors: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float t;varying vec3 tint;varying vec3 wp;
      void main(){vec3 p=position;p.x+=.32*sin(3.*p.y+4.*t+p.z);p.y+=.4*cos(t*4.3+p.z);
        wp=p;tint=color;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float t;uniform sampler2D grain;varying vec3 tint,wp;
      void main(){float heat=texture2D(grain,vec2(wp.x*.11,wp.y*.06-t*.151)).b;
        gl_FragColor=vec4(tint,pow(heat,3.)*1.111);}`,
  })
  scene.add(f.mesh(world.paint))
  world.after.push(() => scene.add(fire.mesh(glow)))
}
export function inferno(world) {
  treeMan(world)
  harp(world, -13, 2.5, 1.45)
  fires(world)
  const f = new Forms()
  owl(f, 7.3, 3.12, 5.81, 2.78)
  f.oval([7.3, 0.35, 5.81], [2.55, 0.576, 1.891], 0x544252)
  world.block(7.3, 5.81, 2.15)
  for (const side of [-1, 1]) {
    f.curl(
      [
        [7.3 + side * 1.36, 2.1, 6.2],
        [7.3 + side * 2.13, 1.83, 7.42],
        [7.3 + side * 3.43, 3.82, 8],
      ],
      [0.214, 0.164, 0.079],
      red
    )
  }
  world.scene.add(f.mesh(world.paint))
}
