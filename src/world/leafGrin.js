import { BufferAttribute, CatmullRomCurve3, Group, MathUtils, Vector3 } from 'three'
import { Forms } from '../forms.js'
import { clamp, color, TAU } from '../paint.js'
import { resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { pulse } from './rig.js'
import { sweep as loft } from './sculpt.js'

export const grinBreathCue = [7.2, 4.51]
const cryAt = 4.12
const forehead = color(0x101719)
const blueBlack = color(0x131d25)
const ultramarine = color(0x41647c)
const ivory = color(0xe9dfb6)
const bodyInk = color(0x12181c)
const bodyBlue = color(0x344352)

function part(form, w, parent, name) {
  const mesh = form.mesh(w.paints[2])
  const geometry = mesh.geometry
  geometry.setAttribute(
    'art',
    new BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
  )
  mesh.name = name
  parent.add(mesh)
  return mesh
}

// Interpolate center and thickness through the sculpted cross sections.
function sweep(form, sections, dye, sides) {
  const centers = new CatmullRomCurve3(
    sections.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom'
  )
  const radii = new CatmullRomCurve3(
    sections.map(([, , , r, d]) => new Vector3(r, d, 0)),
    false,
    'catmullrom'
  )
  const steps = (sections.length - 1) * (sides > 12 ? 3 : 2)
  loft(
    form,
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const { x, y, z } = centers.getPoint(t)
      const { x: r, y: d } = radii.getPoint(t)
      return [x, y, z, Math.max(0.0002, r), Math.max(0.0002, d)]
    }),
    dye,
    sides
  )
}

function muzzleInk(x, y, z) {
  const front = MathUtils.smoothstep(z, 0.05, 0.24)
  const bridge = Math.exp(-(((x + 0.045) / 0.135) ** 2 + ((y + 0.097) / 0.073) ** 2))
  const rake = Math.sin(82 * y - 26 * x + 37 * z + 1.1 * Math.sin(x * 43))
  return blueBlack
    .clone()
    .lerp(ultramarine, clamp(front * (0.06 + 0.73 * bridge + 0.14 * rake)))
    .multiplyScalar(0.91 + 0.095 * Math.sin(41 * z + 49 * x + 13 * y))
}

function hide(x, y, z) {
  const mane = Math.sin(84 * x + 17 * y - 40 * z + 0.7 * Math.sin(27 * y))
  const strokes = 0.09 * mane + 0.045 * Math.sin(119 * x - 31 * y + 71 * z)
  return bodyInk
    .clone()
    .lerp(bodyBlue, clamp(0.22 + 0.17 * Math.sin(z * 9 - x * 17) + strokes))
    .multiplyScalar(0.86 + 0.085 * Math.sin(24 * y + 15 * x))
}

function skull(w, head) {
  const shell = new Forms()
  const sides = w.cpu ? 12 : 24
  // The black crown goes into the shadow above the two eyes. Keep the
  // forehead broad and the muzzle low, with a rounded occiput behind it.
  sweep(
    shell,
    [
      [0.003, -0.185, -0.038, 0.028, 0.042],
      [0.004, -0.139, -0.035, 0.151, 0.116],
      [0.004, -0.065, -0.025, 0.195, 0.131],
      [0.007, 0.012, -0.02, 0.216, 0.152],
      [0.008, 0.079, -0.024, 0.214, 0.16],
      [0.019, 0.139, -0.038, 0.182, 0.139],
      [0.025, 0.182, -0.044, 0.111, 0.092],
      [0.028, 0.2, -0.046, 0.001, 0.001],
    ],
    (x, y, z) => forehead.clone().lerp(muzzleInk(x, y, z), clamp(0.7 - 2.4 * y)),
    sides
  )
  // Cheekbone and the low dorsal surface of the blunt, asymmetric muzzle.
  sweep(
    shell,
    [
      [-0.178, -0.074, 0.049, 0.005, 0.009],
      [-0.145, -0.078, 0.079, 0.032, 0.056],
      [-0.097, -0.093, 0.155, 0.052, 0.077],
      [-0.038, -0.112, 0.201, 0.046, 0.08],
      [0.033, -0.103, 0.159, 0.048, 0.071],
      [0.107, -0.079, 0.101, 0.035, 0.066],
      [0.155, -0.074, 0.058, 0.024, 0.046],
      [0.181, -0.065, 0.029, 0.005, 0.009],
    ],
    muzzleInk,
    sides
  )
  shell.oval([-0.044, -0.125, 0.249], [0.039, 0.017, 0.038], muzzleInk, [0.19, -0.07, 0.14], 23)
  for (const side of [-1, 1]) {
    shell.oval(
      [-0.043 + 0.021 * side, -0.132 + 0.003 * side, 0.279],
      [0.009, 0.003, 0.006],
      0x12191d,
      [-0.35, 0.35 * side, 0.3 * side],
      13
    )
    shell.oval(
      [side * 0.113, 0.062, 0.081],
      [0.065, 0.022, 0.034],
      muzzleInk,
      [0, 0.23 * side, -0.16 * side],
      22
    )
  }
  // Thin pigment ridges follow the curved muzzle into the cheek.
  if (!w.cpu) {
    for (let ridge = 0; ridge < 4; ridge++) {
      const y = 0.009 * ridge
      shell.curl(
        [
          [-0.118, -0.097 + y, 0.231 - y],
          [-0.092, -0.115 + y, 0.256 - y * 0.56],
          [-0.065, -0.13 + y, 0.283 - y * 0.63],
          [-0.039, -0.128 + y, 0.287 - y * 0.5],
        ],
        [0.0004, 0.0028, 0.0019, 0.0003],
        (x, y, z) => muzzleInk(x, y, z).lerp(ultramarine, 0.3),
        14,
        5
      )
    }
  }
  // The recessed throat remains dark when the lower jaw drops.
  shell.oval([-0.006, -0.148, 0.129], [0.157, 0.077, 0.098], 0x101013, [0.26, 0, 0.065], 26)
  return part(shell, w, head, 'Сине-чёрная голова')
}

function lowerJaw(w, head) {
  const jaw = new Group()
  jaw.position.set(0, -0.078, 0.019)
  head.add(jaw)
  const form = new Forms()
  const rim = [
    [-0.183, -0.013, 0.12],
    [-0.143, -0.083, 0.174],
    [-0.1, -0.129, 0.216],
    [-0.05, -0.135, 0.235],
    [0.004, -0.118, 0.232],
    [0.076, -0.086, 0.195],
    [0.143, -0.046, 0.145],
    [0.19, -0.002, 0.09],
  ]
  const sides = w.cpu ? 10 : 20
  form.oval([-0.002, -0.084, 0.115], [0.154, 0.06, 0.089], muzzleInk, [-0.28, 0, 0.085], 24)
  form.oval([-0.041, -0.099, 0.167], [0.076, 0.015, 0.03], 0x211a1c, [0.01, 0, 0.087], 16)
  sweep(
    form,
    rim.map(([x, y, z], i) => {
      const width = Math.sin((Math.PI * i) / (rim.length - 1))
      return [x, y - 0.004, z - 0.012, 0.002 + 0.019 * width, 0.003 + 0.02 * width]
    }),
    muzzleInk,
    sides
  )
  // The small pale crescent sits on the lower ridge, fading where the
  // upturned corners of the mouth pass back into the blue cheek.
  sweep(
    form,
    rim.map(([x, y, z], i) => {
      const width = [0.0005, 0.0028, 0.009, 0.01, 0.006, 0.003, 0.001, 0.0004][i]
      return [x, y + 0.003, z + 0.004, width, width * 0.7 + 0.0005]
    }),
    (x, y, z) => {
      const pale = Math.exp(-(((x + 0.067) / 0.104) ** 2))
      return muzzleInk(x, y, z).lerp(ivory, 0.9 * pale + 0.04 * Math.sin(83 * x))
    },
    sides
  )
  part(form, w, jaw, 'Светлый серп нижней челюсти')
  return jaw
}

function eye(w, head, d) {
  const socket = new Group()
  socket.position.set(d * 0.108 + 0.004, 0.042 + d * 0.004, 0.103 - d * 0.004)
  socket.rotation.set(-0.12, d * 0.18, d * 0.13)
  socket.scale.set(0.88, 0.8, 0.83)
  head.add(socket)

  const lid = new Forms()
  lid.oval([0, 0, 0], [0.047, 0.027, 0.027], 0x12181d, [0, 0, 0], 20)
  lid.curl(
    [
      [-0.044, -0.004, 0.007],
      [-0.025, 0.021, 0.02],
      [0.009, 0.024, 0.023],
      [0.043, 0.005, 0.01],
    ],
    [0.001, 0.006, 0.005, 0.001],
    muzzleInk,
    18,
    7
  )
  part(lid, w, socket, 'Веко')

  const aperture = new Group()
  socket.add(aperture)
  const globe = new Forms()
  globe.oval([0, 0, 0.018], [0.033, 0.019, 0.018], 0x18232a, [0, 0, 0], 23)
  part(globe, w, aperture, 'Глазное яблоко')

  const gaze = new Group()
  gaze.position.z = 0.026
  aperture.add(gaze)
  const iris = new Forms()
  iris.oval([0, 0, 0.004], [0.019, 0.016, 0.009], 0x687f82, [0, 0, 0], 21)
  iris.oval([-0.004, 0.002, 0.011], [0.013, 0.012, 0.005], 0x152129, [0, 0, 0], 18)
  iris.curl(
    [
      [0.003, -0.014, 0.01],
      [0.012, -0.009, 0.014],
      [0.015, 0.001, 0.015],
      [0.01, 0.01, 0.012],
    ],
    [0.0006, 0.0035, 0.0041, 0.0007],
    0xc8cfc0,
    16,
    6
  )
  iris.oval([-0.006, 0.006, 0.016], [0.005, 0.004, 0.002], 0xebe9d4, [0, 0, 0], 12)
  part(iris, w, gaze, 'Блик и зрачок')
  return { aperture, gaze }
}

function body(w, root) {
  const sides = w.cpu ? 10 : 20
  const p = new Vector3()
  const ground = (x, z) => {
    root.localToWorld(p.set(x, 0, z))
    p.y = terrainY(w.ground, p.x, p.z)
    return root.worldToLocal(p).y
  }
  const form = new Forms()
  sweep(
    form,
    [
      [-0.026, 0.62, -0.12, 0.012, 0.025],
      [-0.009, 0.77, -0.141, 0.118, 0.115],
      [0.007, 0.99, -0.134, 0.154, 0.157],
      [0.027, 1.18, -0.133, 0.128, 0.158],
      [0.022, 1.4, -0.12, 0.12, 0.149],
      [-0.014, 1.58, -0.086, 0.177, 0.161],
      [-0.025, 1.74, -0.082, 0.145, 0.135],
      [-0.012, 1.87, -0.058, 0.093, 0.107],
      [0.006, 1.998, -0.032, 0.057, 0.071],
    ],
    hide,
    sides
  )
  const chest = part(form, w, root, 'Грудь и согнутая спина')

  const limbs = new Forms()
  for (const d of [-1, 1]) {
    const foreX = 0.138 * d
    const foreZ = 0.175 - d * 0.034
    const foreY = ground(foreX, foreZ)
    sweep(
      limbs,
      [
        [0.09 * d, 1.67, -0.046, 0.029, 0.04],
        [0.139 * d, 1.54, -0.023, 0.073, 0.077],
        [0.166 * d, 1.33, 0.013, 0.054, 0.058],
        [0.159 * d, 1.09, 0.08, 0.037, 0.046],
        [0.169 * d, 0.82, 0.08, 0.041, 0.042],
        [0.15 * d, 0.44, 0.108, 0.028, 0.031],
        [foreX, foreY + 0.095, foreZ - 0.028, 0.03, 0.033],
        [foreX, foreY + 0.047, foreZ, 0.045, 0.048],
      ],
      hide,
      sides
    )
    const hindX = 0.108 * d
    const hindZ = -0.224 + 0.021 * d
    const hindY = ground(hindX, hindZ)
    sweep(
      limbs,
      [
        [0.085 * d, 1.06, -0.146, 0.048, 0.073],
        [0.134 * d, 0.878, -0.099, 0.098, 0.09],
        [0.145 * d, 0.612, -0.08, 0.066, 0.071],
        [0.137 * d, 0.47, -0.167, 0.049, 0.059],
        [0.12 * d, 0.266, -0.264, 0.035, 0.041],
        [hindX, hindY + 0.11, hindZ - 0.036, 0.029, 0.034],
        [hindX, hindY + 0.043, hindZ, 0.04, 0.044],
      ],
      hide,
      sides
    )
    for (const [x, y, z] of [
      [foreX, foreY, foreZ],
      [hindX, hindY, hindZ],
    ]) {
      limbs.oval([x, y + 0.033, z], [0.052, 0.033, 0.067], hide, [0, d * 0.12, 0], 17)
      for (let digit = -1; digit <= 1; digit++) {
        const dx = x + digit * 0.025
        const dz = z + 0.053 - Math.abs(digit) * 0.007
        const floor = ground(dx, dz)
        limbs.oval([dx, floor + 0.019, dz], [0.015, 0.019, 0.037], hide, [0.12, digit * 0.13, 0], 12)
        if (!w.cpu) {
          limbs.curl(
            [
              [dx, floor + 0.025, dz + 0.019],
              [dx, floor + 0.02, dz + 0.036],
              [dx, floor + 0.008, dz + 0.046],
            ],
            [0.006, 0.005, 0.0005],
            0x505052,
            8,
            6
          )
        }
      }
    }
  }
  part(limbs, w, root, 'Лапы в щели между инструментами').position.y = 0.002
  return chest
}

export function leafGrin(w, parent) {
  const root = new Group()
  root.name = 'Синий зверь у арфы'
  root.position.set(0.84, 0, -1.34)
  parent.add(root)
  const chest = body(w, root)
  const head = new Group()
  head.name = 'Морда'
  head.position.set(0, 2.02, 0)
  root.add(head)
  skull(w, head)
  const jaw = lowerJaw(w, head)
  const eyes = [-1, 1].map((d) => eye(w, head, d))
  resonator(w, 'grinBreath', jaw, [-0.034, -0.092, 0.251])

  const [period, breathAt] = grinBreathCue
  function pose(time) {
    const t = MathUtils.euclideanModulo(time, period)
    const air = Math.sin((2 * TAU * t) / period)
    const listen = pulse(t, cryAt + 0.03, cryAt + 0.23, 4.93, 5.84)
    const exhale = pulse(t, breathAt - 0.24, breathAt, breathAt + 0.025, 5.07)
    const blink = Math.max(pulse(t, 1.73, 1.8, 1.84, 1.98), pulse(t, 5.08, 5.15, 5.18, 5.34))
    chest.scale.set(1 + 0.025 * air + 0.022 * listen, 1 + 0.005 * air, 1 + 0.032 * air - 0.026 * exhale)
    head.position.set(0.014 * listen, 2.02 + 0.011 * air - 0.017 * exhale, -0.012 * listen)
    head.rotation.set(0.045 * listen + 0.018 * exhale, 0.16 * listen, -0.075 * listen + 0.012 * air)
    jaw.rotation.x = 0.028 * air * (1 - exhale) + 0.27 * exhale
    for (const { aperture, gaze } of eyes) {
      aperture.scale.y = 1 - 0.95 * blink
      gaze.position.x = 0.008 * listen + 0.0018 * air
      gaze.position.y = 0.003 * listen
      gaze.rotation.y = 0.37 * listen
    }
  }
  pose(0)
  w.animate.push(pose)
  return root
}
