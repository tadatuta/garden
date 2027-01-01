import { bridgeLeg, bridgeArm, bendArm } from './limbs.js'
import { nativeDigit, nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { fitProfile } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const hip = [0.177, 0.332, 0.001]
const neck = [-0.193, 0.493, 0.015]
const nearShoulder = [-0.139, 0.458, 0.079]
const farShoulder = [-0.091, 0.454, -0.085]
const elbow = [-0.287, 0.317, 0.137]
const wrist = [-0.436, 0.278, 0.132]
const farWrist = [-0.173, 0.216, -0.151]
const umber = color(0x191910)
const olive = color(0x5a5331)
const earth = color(0x92773e)
const straw = color(0xe2bb56)
const glaze = color(0xf7da7b)
const hollow = (p, centre, width) => Math.exp(-(((p - centre) / width) ** 2))
const relative = (p, pivot) => p.map((v, i) => v - pivot[i])

function skin(x, y, z, reflection = 0, shade = 1) {
  const grain =
    0.056 * Math.sin(158 * x + 87 * y + 209 * z) + 0.036 * Math.cos(255 * x - 119 * y + 76 * z)
  const wash = 0.065 * Math.cos(39 * x + 37 * y - 22 * z) + 0.04 * Math.sin(45 * x - 62 * y)
  const fire = reflection * (0.95 + wash + grain)
  return umber
    .clone()
    .lerp(olive, clamp(0.55 + 0.25 * fire + grain + wash))
    .lerp(earth, clamp(0.86 * fire))
    .lerp(straw, clamp(1.4 * (fire - 0.25)))
    .lerp(glaze, clamp(1.06 * (fire - 0.77)))
    .multiplyScalar(shade)
}

function contour(stations) {
  const rows = []
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i]
    const b = stations[i + 1]
    const before = stations[Math.max(0, i - 1)]
    const after = stations[Math.min(stations.length - 1, i + 2)]
    rows.push(
      a,
      a.map((v, j) => (9 * (v + b[j]) - before[j] - after[j]) / 16)
    )
  }
  rows.push(stations.at(-1))
  return rows
}

function trunk(form, sides) {
  // Rows run from the undercurve of the pelvis to the base of the skull.
  // The dorsal and ventral radii differ across the fold of the waist.
  const rows = contour([
    [0.309, 0.322, 0.001, 0.012, 0.01, 0.001, -0.15],
    [0.293, 0.329, 0.004, 0.045, 0.052, 0.052, -0.13],
    [0.262, 0.337, 0.001, 0.071, 0.078, 0.091, -0.13],
    [0.224, 0.343, -0.004, 0.096, 0.092, 0.111, -0.15],
    [0.171, 0.349, -0.005, 0.101, 0.085, 0.117, -0.17],
    [0.118, 0.357, -0.008, 0.095, 0.073, 0.102, -0.22],
    [0.068, 0.368, -0.009, 0.097, 0.066, 0.092, -0.24],
    [0.023, 0.384, -0.005, 0.1, 0.073, 0.093, -0.29],
    [-0.017, 0.4, -0.001, 0.106, 0.087, 0.101, -0.31],
    [-0.053, 0.417, 0.004, 0.098, 0.091, 0.109, -0.42],
    [-0.089, 0.434, 0.008, 0.083, 0.08, 0.113, -0.49],
    [-0.119, 0.453, 0.009, 0.069, 0.063, 0.101, -0.54],
    [-0.145, 0.469, 0.01, 0.063, 0.049, 0.08, -0.59],
    [-0.171, 0.481, 0.012, 0.053, 0.032, 0.061, -0.64],
    [-0.19, 0.498, 0.014, 0.042, 0.027, 0.048, -0.74],
    [-0.199, 0.523, 0.018, 0.032, 0.028, 0.035, -0.83],
    [-0.209, 0.538, 0.018, 0.003, 0.003, 0.003, -0.91],
  ])
  const back = rings(
    form,
    rows.length,
    sides,
    (i, a) => {
      const [x, y, z, dorsal, chest, depth, angle] = rows[i]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const blade =
        hollow(x, -0.071 + 0.023 * s, 0.081) * hollow(Math.abs(s), 0.57, 0.22) * Math.max(0, c)
      const sacrum = hollow(x, 0.205, 0.069) * hollow(Math.abs(s), 0.52, 0.3) * Math.max(0, c)
      const spine = hollow(x, 0.064, 0.176) * hollow(s, 0, 0.18) * Math.max(0, c)
      const rib = hollow(x, -0.016, 0.086) * hollow(c, -0.54, 0.37)
      const r = c * (c > 0 ? dorsal : chest) + 0.019 * blade + 0.009 * sacrum - 0.009 * spine
      return relative(
        [
          x - r * Math.sin(angle),
          y + r * Math.cos(angle) - 0.012 * s * hollow(x, -0.107, 0.1),
          z + s * (depth + 0.013 * rib),
        ],
        hip
      )
    },
    (x, y, z) => {
      const side = clamp(0.21 + 7 * z)
      const shoulder = hollow(x, -0.268, 0.108) * hollow(y, 0.153 - 0.53 * (x + 0.268), 0.039)
      const spine = hollow(x, -0.108, 0.18) * hollow(y, 0.126 - 0.23 * x, 0.034)
      const rib = hollow(x, -0.161, 0.088) * hollow(y, 0.052 + 0.4 * z, 0.023)
      const streak = 0.77 + 0.19 * Math.sin(165 * (y + 0.53 * x) + 43 * z) + 0.09 * Math.cos(73 * x)
      const crease = hollow(x, -0.22, 0.058) * hollow(y, 0.04 + 0.12 * z, 0.016)
      return skin(
        x,
        y,
        z,
        (0.69 * shoulder + 0.23 * spine + 0.14 * rib) * streak * side,
        0.97 - 0.3 * crease
      )
    }
  )
  modelTrunk(back, sides, {
    hip: rows.findIndex((p) => p[0] <= 0.215),
    chest: rows.findIndex((p) => p[0] <= -0.071),
    reach: 0.135,
    strength: 0.63,
    front: Math.PI,
  })
  join(back, relative(nearShoulder, hip), [0.087, 0.086, 0.079], 0.78)
  join(back, relative(farShoulder, hip), [0.081, 0.083, 0.073], 0.69)
  join(back, [0.038, -0.015, 0.006], [0.127, 0.105, 0.133], 0.89)
}

function face(form, sides) {
  const rows = contour([
    [0.014, -0.051, -0.048, 0.002, 0],
    [0.021, -0.073, -0.025, 0.024, 0.002],
    [0.031, -0.082, 0.009, 0.037, 0.004],
    [0.042, -0.078, 0.027, 0.042, 0.003],
    [0.052, -0.079, 0.042, 0.047, 0.002],
    [0.059, -0.082, 0.056, 0.05, 0.003],
    [0.07, -0.08, 0.066, 0.054, 0.004],
    [0.08, -0.082, 0.072, 0.057, 0.004],
    [0.088, -0.085, 0.073, 0.059, 0.004],
    [0.097, -0.087, 0.074, 0.06, 0.004],
    [0.11, -0.089, 0.073, 0.061, 0.004],
    [0.123, -0.091, 0.069, 0.062, 0.005],
    [0.136, -0.09, 0.061, 0.062, 0.005],
    [0.149, -0.082, 0.052, 0.058, 0.004],
    [0.161, -0.067, 0.042, 0.052, 0.003],
    [0.171, -0.054, 0.026, 0.044, 0.003],
    [0.18, -0.043, 0.011, 0.03, 0.001],
    [0.188, -0.024, -0.016, 0.007, 0.001],
    [0.189, -0.02, -0.018, 0.001, 0],
  ])
  return rings(
    form,
    rows.length,
    sides,
    (i, a) => {
      const [y, left, right, depth, z] = rows[i]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const socket = hollow(y, 0.109, 0.012) * hollow(c, -0.71, 0.24)
      const cheek = hollow(y, 0.082, 0.022) * hollow(c, -0.42, 0.41)
      const chin = hollow(y, 0.036, 0.016) * hollow(c, -0.48, 0.44)
      const front = Math.max(0, -c)
      const bridge = 0.022 * hollow(y, 0.091, 0.015) * front ** 13
      const ala = 0.005 * hollow(y, 0.082, 0.008) * hollow(Math.abs(s), 0.23, 0.12) * front
      const lips = 0.008 * hollow(y, 0.055, 0.009) * front ** 6
      const cheekPlane = 0.005 * cheek * front
      const x = (left + right + (right - left) * c) / 2 - bridge - ala - lips - cheekPlane
      return [
        x,
        y + 0.0045 * s * hollow(y, 0.108, 0.048),
        z + s * (depth + 0.009 * cheek - 0.009 * socket + 0.004 * chin),
      ]
    },
    (x, y, z) => {
      const turned = clamp(0.63 + 8.3 * z)
      const cheek = hollow(x, -0.062, 0.029) * hollow(y, 0.072 + 0.21 * x, 0.034)
      const brow = hollow(x, -0.079 + 0.13 * (y - 0.128), 0.015) * hollow(y, 0.133, 0.041)
      const ridge = hollow(x, -0.091, 0.016) * hollow(y, 0.097, 0.035)
      const temple = hollow(x, -0.037, 0.026) * hollow(y, 0.098, 0.029)
      const streak = 0.98 + 0.13 * Math.sin(175 * (x - 0.13 * y) + 41 * z)
      const hairline = 0.157 - 0.62 * Math.max(0, x + 0.043) - 0.043 * hollow(x, 0.059, 0.018)
      const hair = clamp(0.08 + (y - hairline) * 111 + 0.19 * Math.sin(x * 283 + z * 67))
      return skin(
        x,
        y,
        z,
        turned * (1.22 * cheek + (0.89 * brow + 0.68 * ridge) * streak + 0.2 * temple)
      ).lerp(umber, hair * (0.89 + 0.07 * Math.sin(131 * x - 85 * y + 114 * z)))
    }
  )
}

function features(form, profile) {
  fitProfile(profile, 0.102, 0.102, 0.002, 0.004)
  const mirrored = profile.clone().scale(1, 1, -1)
  const depths = [surfaceSampler(profile, 0.03, 0.142), surfaceSampler(mirrored, 0.03, 0.142)]
  mirrored.dispose()
  const eyes = []
  for (const [i, side] of [1, -1].entries()) {
    const p = (x, y, lift = 0) => [x, y, side * (depths[i](x, y, 0.039) + lift)]
    const eye = p(-0.073, 0.108, 0.001)
    eyes.push(p)
    const thick = (x, y, z) => skin(x, y, z, side === 1 ? 0.34 : 0.11)
    form.oval(eye, [0.0112, 0.0043, 0.0022], 0x332b19, [0, -0.63 * side, 0.11], 13)
    form.curl(
      [p(-0.083, 0.107), p(-0.077, 0.112, 0.0017), p(-0.068, 0.113, 0.001), p(-0.062, 0.11)],
      [0.0006, 0.0026, 0.0022, 0.0008],
      side === 1 ? 0x9c814c : 0x635434,
      12,
      6
    )
    form.curl(
      [p(-0.081, 0.12), p(-0.07, 0.123, 0.001), p(-0.058, 0.122), p(-0.052, 0.119)],
      [0.0007, 0.0026, 0.0019, 0.0005],
      side === 1 ? 0x796239 : 0x4b3f2b,
      12,
      6
    )
    form.oval(p(0.022, 0.087, 0.002), [0.0123, 0.021, 0.007], thick, [0.17 * side, 0, -0.29], 16)
    form.oval(p(0.02, 0.086, 0.008), [0.0062, 0.0118, 0.0019], 0x352e1d, [0, 0, -0.3], 11)
    form.curl(
      [p(0.018, 0.075, 0.007), p(0.027, 0.081, 0.009), p(0.027, 0.094, 0.007), p(0.02, 0.103, 0.003)],
      [0.0006, 0.0026, 0.0025, 0.0008],
      thick,
      11,
      6
    )
    form.oval(p(-0.09, 0.083, 0.001), [0.0049, 0.0025, 0.0019], 0x4d3c20, [0, -0.56 * side, 0.26], 12)
  }
  form.curl(
    [
      [-0.066, 0.054, -0.021],
      [-0.083, 0.055, -0.01],
      [-0.086, 0.054, 0.008],
      [-0.065, 0.053, 0.025],
    ],
    [0.0005, 0.0027, 0.0028, 0.0005],
    0x3e2e1b,
    15,
    7
  )
  return eyes
}

const legs = [
  [
    [0.218, 0.37, 0.059, 0.006, 0.009],
    [0.193, 0.336, 0.068, 0.058, 0.059],
    [0.161, 0.304, 0.084, 0.07, 0.068],
    [0.119, 0.265, 0.103, 0.065, 0.063],
    [0.065, 0.225, 0.129, 0.053, 0.044],
    [0.012, 0.203, 0.139, 0.039, 0.038],
    [-0.028, 0.184, 0.141, 0.033, 0.034],
    [-0.034, 0.156, 0.138, 0.031, 0.031],
    [-0.016, 0.129, 0.128, 0.036, 0.034],
    [-0.005, 0.103, 0.121, 0.034, 0.032],
    [0.001, 0.073, 0.115, 0.021, 0.022],
    [-0.007, 0.043, 0.113, 0.018, 0.022],
    [-0.021, 0.025, 0.115, 0.023, 0.026],
    [-0.049, 0.019, 0.122, 0.022, 0.028],
    [-0.078, 0.015, 0.126, 0.016, 0.035],
    [-0.106, 0.011, 0.129, 0.012, 0.038],
  ],
  [
    [0.252, 0.36, -0.057, 0.007, 0.009],
    [0.228, 0.325, -0.074, 0.062, 0.052],
    [0.197, 0.292, -0.084, 0.073, 0.055],
    [0.159, 0.255, -0.096, 0.056, 0.047],
    [0.114, 0.219, -0.111, 0.044, 0.04],
    [0.081, 0.197, -0.126, 0.035, 0.035],
    [0.069, 0.175, -0.133, 0.03, 0.031],
    [0.09, 0.153, -0.137, 0.027, 0.029],
    [0.135, 0.125, -0.137, 0.035, 0.032],
    [0.178, 0.095, -0.134, 0.03, 0.027],
    [0.212, 0.063, -0.131, 0.022, 0.022],
    [0.231, 0.033, -0.13, 0.02, 0.022],
    [0.215, 0.024, -0.134, 0.024, 0.024],
    [0.189, 0.017, -0.138, 0.018, 0.028],
    [0.157, 0.013, -0.143, 0.015, 0.032],
    [0.133, 0.01, -0.148, 0.012, 0.033],
  ],
]

function support(form, sides, stations, near) {
  const painted = (x, y, z) => {
    const outer = near ? clamp(0.23 + 4 * z) : 0.27
    const patella = hollow(x, near ? -0.036 : 0.052, 0.042) * hollow(y, 0.189, 0.056)
    const shin = hollow(x, near ? -0.018 : 0.155, 0.03) * hollow(y, 0.102, 0.06)
    const ankle = hollow(y, 0.047, 0.026) * hollow(z, near ? 0.139 : -0.151, 0.028)
    return skin(
      x,
      y,
      z,
      outer * (0.28 * patella + 0.19 * shin + 0.17 * ankle),
      0.65 + 0.25 * clamp(2.4 * y)
    )
  }
  const [x, y, z] = stations.at(-1)
  const leg = sweep(
    form,
    contour([
      ...stations,
      [x - 0.013, y * 0.76, z, 0.008, 0.029],
      [x - 0.022, y * 0.71, z, 0.001, 0.002],
    ]),
    painted,
    sides
  )
  bridgeLeg(leg, sides, 12, 2 * (stations.length - 5))
  const p = leg.attributes.position
  for (let i = 0; i < p.count; i++) {
    const under = clamp((0.044 - p.getY(i)) * 19)
    p.setY(i, Math.max(0, p.getY(i) - 0.005 * under))
  }
  leg.computeVertexNormals()
  join(leg, [0.188, 0.307, near ? 0.064 : -0.065], [0.121, 0.1, 0.091], 0.91)
  const toeLengths = [0.027, 0.024, 0.021, 0.016, 0.013]
  const toeBases = [-0.008, -0.002, 0.002, -0.002, 0.016]
  for (const [i, length] of toeLengths.entries()) {
    const sign = near ? 1 : -1
    const toe = [x + toeBases[i], 0.0079 - 0.0007 * i, z + sign * (0.014 * i - 0.028)]
    const halfWidth = 0.0111 - i * 0.00108
    form.oval(toe, [length, toe[1], halfWidth], painted, [0, sign * (0.105 + 0.019 * i), 0], 13)
    form.oval(
      [toe[0] - 0.57 * length, 1.85 * toe[1], toe[2]],
      [0.22 * length, 0.0011, 0.6 * halfWidth],
      near ? 0x51472a : 0x362f1e,
      [0, sign * 0.13, 0.01],
      10
    )
  }
}

const reaching = contour([
  [-0.105, 0.477, 0.038, 0.004, 0.006],
  [-0.126, 0.468, 0.068, 0.037, 0.035],
  [...nearShoulder, 0.046, 0.046],
  [-0.157, 0.433, 0.105, 0.049, 0.044],
  [-0.18, 0.409, 0.123, 0.044, 0.036],
  [-0.214, 0.373, 0.134, 0.034, 0.032],
  [-0.247, 0.338, 0.139, 0.024, 0.027],
  [-0.271, 0.321, 0.138, 0.023, 0.025],
  [...elbow, 0.025, 0.024],
  [-0.309, 0.314, 0.134, 0.027, 0.023],
  [-0.339, 0.307, 0.131, 0.027, 0.022],
  [-0.375, 0.294, 0.131, 0.022, 0.019],
  [-0.411, 0.285, 0.131, 0.015, 0.014],
  [...wrist, 0.012, 0.012],
  [-0.442, 0.276, 0.132, 0.011, 0.011],
])
const tucked = contour([
  [-0.089, 0.473, -0.047, 0.005, 0.006],
  [...farShoulder, 0.044, 0.037],
  [-0.079, 0.428, -0.11, 0.041, 0.035],
  [-0.06, 0.386, -0.129, 0.036, 0.032],
  [-0.042, 0.341, -0.139, 0.029, 0.029],
  [-0.029, 0.3, -0.146, 0.024, 0.024],
  [-0.035, 0.269, -0.149, 0.023, 0.022],
  [-0.058, 0.251, -0.151, 0.024, 0.023],
  [-0.089, 0.239, -0.151, 0.023, 0.021],
  [-0.129, 0.226, -0.152, 0.015, 0.014],
  [...farWrist, 0.011, 0.011],
  [-0.179, 0.215, -0.15, 0.009, 0.01],
])

function arm(form, sides, near) {
  const rows = near ? reaching : tucked
  const surface = sweep(
    form,
    rows.map(([x, y, z, r, d]) => [...relative([x, y, z], hip), r, d]),
    (x, y, z) => {
      const streak = hollow(y, 0.127 + 0.9 * (x + 0.307), 0.03) * hollow(x, -0.379, 0.13)
      const flecks = 0.82 + 0.22 * Math.sin(129 * (y - 0.9 * x) + 28 * z) + 0.08 * Math.sin(203 * x)
      const forearm = hollow(x, -0.57, 0.112) * hollow(y, -0.033 + 0.31 * (x + 0.57), 0.022)
      const edge = hollow(z, 0.139, 0.049)
      return skin(
        x,
        y,
        z,
        near ? (0.99 * streak * flecks + 0.41 * forearm) * edge : 0.09,
        near ? 0.95 : 0.72
      )
    },
    sides
  )
  join(surface, relative(near ? nearShoulder : farShoulder, hip), [0.087, 0.086, 0.079], 0.82)
}

function handRig(part, body, near, sides) {
  const which = near ? 'ближн' : 'дальн'
  const painted = (x, y, z) => {
    const tendon = hollow(x, -0.039, 0.027) * hollow(z, 0.009, 0.012) * (0.75 + 0.25 * Math.cos(349 * y))
    return skin(x, y, z, near ? 0.13 + 0.24 * tendon : 0.06, near ? 0.86 : 0.72)
  }
  const form = part(which + 'яя ладонь')
  sweep(
    form,
    contour([
      [0.011, 0, 0, 0.004, 0.004],
      [0.003, 0.001, 0, 0.011, 0.01],
      [-0.013, 0.002, 0.001, 0.019, 0.013],
      [-0.032, 0.002, 0.001, 0.022, 0.012],
      [-0.05, 0.001, 0, 0.021, 0.01],
      [-0.061, 0, -0.001, 0.015, 0.007],
      [-0.064, 0, -0.002, 0.002, 0.002],
    ]),
    painted,
    sides
  )
  nativePalm(form.shapes[0], supporting(), sides, near ? -1 : 1)
  const palm = mount(form, body, relative(near ? wrist : farWrist, hip))
  const digits = [0.051, 0.056, 0.051, 0.038].map((length, i) => {
    const f = part(which + 'ий палец ' + (i + 2))
    const r = 0.0059 - i * 0.00042
    const curl = (near ? 1 : 1.3) * (0.013 + 0.0018 * i)
    sweep(
      f,
      contour([
        [0.008, 0, 0.002, r * 0.54, r * 0.63],
        [0, 0, 0, r, r * 0.89],
        [-0.015, 0, -0.002, r * 0.86, r * 0.83],
        [-0.45 * length, 0, -0.0045, r * 0.91, r * 0.8],
        [-0.65 * length, -0.001, -0.58 * curl, r * 0.74, r * 0.69],
        [-0.87 * length, -0.002, -0.87 * curl, r * 0.67, r * 0.63],
        [-length, -0.002, -curl, r * 0.48, r * 0.49],
        [-length - 0.002, -0.002, -curl - 0.001, 0.0004, 0.0004],
      ]),
      painted,
      sides
    )
    nativeDigit(f.shapes[0], supporting(), sides, i + 1)
    f.oval(
      [-0.89 * length, -0.001, -0.87 * curl + 0.53 * r],
      [0.098 * length, r * 0.55, 0.0012],
      near ? 0x78664a : 0x57472d,
      [0, -0.28, 0],
      11
    )
    return mount(f, palm, [-0.05 - 0.003 * (1.5 - Math.abs(i - 1.5)), 0.0185 - 0.0123 * i, -0.001])
  })
  const digit = part(which + 'ий большой палец')
  sweep(
    digit,
    contour([
      [0.005, -0.006, -0.001, 0.005, 0.005],
      [-0.003, 0.001, 0, 0.009, 0.008],
      [-0.013, 0.01, -0.001, 0.008, 0.007],
      [-0.025, 0.013, -0.006, 0.0067, 0.0062],
      [-0.037, 0.009, -0.012, 0.006, 0.0055],
      [-0.041, 0.006, -0.014, 0.0034, 0.004],
      [-0.044, 0.005, -0.015, 0.0005, 0.0005],
    ]),
    painted,
    sides
  )
  nativeDigit(digit.shapes[0], supporting(), sides, 0)
  digit.oval(
    [-0.037, 0.01, -0.007],
    [0.0052, 0.004, 0.0014],
    near ? 0x837052 : 0x57472d,
    [0, -0.22, -0.11],
    11
  )
  const thumb = mount(digit, palm, [-0.016, 0.014, 0.001])
  return { palm, digits, thumb }
}

function point(parent, name, xyz) {
  const marker = new Object3D()
  marker.name = name
  marker.position.set(...xyz)
  parent.add(marker)
  return marker
}

export function goldLean(w, parent) {
  const root = new Group()
  root.name = 'Пригнувшийся человек с золотым профилем'
  parent.add(root)
  const part = (name) => new Model(w, 1512, 213, 'Золотой профиль · ' + name)
  const sides = w.cpu ? 14 : 28
  const torso = part('корпус')
  trunk(torso, w.cpu ? 24 : 48)
  const body = mount(torso, root, hip)
  const feet = legs.map((row, i) => {
    const name = i ? 'дальняя опора' : 'ближняя опора'
    const form = part(name)
    support(form, sides, row, !i)
    const [x, , z] = row.at(-1)
    return point(mount(form, root, [0, 0, 0]), name, [x + 0.016, 0, z])
  })

  const profile = part('голова')
  const eyes = features(profile, face(profile, w.cpu ? 30 : 60))
  const head = mount(profile, body, relative(neck, hip))
  const irises = eyes.map((onFace, i) => {
    const form = part(i ? 'дальний глаз' : 'ближний глаз')
    const side = i ? -1 : 1
    form.oval([0, 0, 0], [0.0037, 0.003, 0.0015], 0x7e6d42, [0, -0.43 * side, 0.11], 12)
    form.oval([-0.0005, 0, 0.0012 * side], [0.0016, 0.002, 0.0009], 0x292419, [], 10)
    return mount(form, head, onFace(-0.0766, 0.108, 0.0023))
  })
  const lips = part('нижняя губа')
  lips.curl(
    [
      [-0.067, -0.004, -0.019],
      [-0.081, -0.005, -0.008],
      [-0.083, -0.004, 0.008],
      [-0.065, -0.004, 0.024],
    ],
    [0.0007, 0.0019, 0.0023, 0.0006],
    0x836334,
    16,
    7
  )
  const lip = mount(lips, head, [0, 0.054, 0])
  const mouth = point(lip, 'Выдох человека с золотым профилем', [-0.084, -0.003, 0.002])
  const close = part('протянутая рука')
  const far = part('дальняя рука')
  arm(close, sides, true)
  const weights = bridgeArm(close, sides, 16, 9)
  arm(far, sides, false)
  bridgeArm(far, sides, 14)
  const nearArm = mount(close, body, [0, 0, 0])
  mount(far, body, [0, 0, 0])
  const nearHand = handRig(part, body, true, sides)
  const farHand = handRig(part, body, false, sides)
  const hand = point(nearHand.palm, 'Кисть у края моста', [-0.036, 0.003, 0.005])
  farHand.palm.rotation.set(-0.23, 0.1, 0.17)
  farHand.thumb.rotation.set(-0.06, -0.13, -0.23)
  for (const [i, digit] of farHand.digits.entries())
    digit.rotation.set(i * 0.05, -0.21 - 0.08 * i, 0.04 * i)

  const armGeometry = nearArm.geometry
  const p = armGeometry.attributes.position
  p.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  const [ex, ey] = relative(elbow, hip)
  const [wx, wy, wz] = relative(wrist, hip)
  const eye = new Vector3()
  let lastFold
  function pose(time, viewer) {
    const t = ((time % period) + period) % period
    const breath = 0.0054 * Math.sin((TAU * 4 * t) / period) + 0.0028 * Math.sin((TAU * 7 * t) / period)
    const intake = pulse(t, 7.74, 8.35, 8.54, 9.19)
    const release = pulse(t, 8.33, 8.64, 8.83, 9.24)
    const reach = pulse(t, 8.89, 9.45, 9.64, 10.77)
    const unfurl = pulse(t, 9.14, 9.45, 9.76, 10.35)
    let gaze = 0
    let turn = 0
    if (viewer && t > 14.05 && t < 16.15) {
      root.worldToLocal(eye.copy(viewer))
      if (eye.z > 0.45 && eye.lengthSq() < 13) {
        gaze = pulse(t, 14.05, 14.63, 15.24, 16.15)
        turn = clamp(Math.atan2(eye.z, -eye.x) - 0.11, 0, 0.43)
      }
    }
    body.rotation.set(0.018 * gaze, 0.027 * gaze, breath - 0.024 * intake - 0.013 * reach)
    body.scale.set(1, 1 + breath + 0.01 * intake, 1 + 1.8 * breath + 0.017 * intake)
    head.rotation.set(
      0.026 * intake - 0.065 * gaze,
      0.11 + 0.1 * intake + turn * gaze,
      0.149 - 0.079 * release - 0.08 * reach + 0.125 * gaze
    )
    lip.rotation.z = 0.1 * release
    lip.position.y = 0.054 - 0.0011 * release
    for (const [i, iris] of irises.entries()) {
      iris.position.set(
        ...eyes[i](-0.0766 + 0.0044 * gaze, 0.108 - 0.0022 * reach + 0.0016 * intake, 0.0023)
      )
    }
    for (const [i, digit] of nearHand.digits.entries()) {
      digit.rotation.set(
        0.025 * i,
        -0.19 - 0.061 * i + (0.25 + 0.037 * i) * unfurl,
        0.037 * i + (i - 1.6) * 0.062 * unfurl
      )
    }
    nearHand.thumb.rotation.set(-0.17 + 0.1 * unfurl, -0.12 + 0.08 * unfurl, -0.24 - 0.12 * unfurl)
    const fold = 0.11 * reach - 0.035 * intake
    nearHand.palm.rotation.set(0.15 - 0.22 * unfurl, 0.062 * reach, 0.235 + fold + 0.076 * unfurl)
    if (fold === lastFold) return
    lastFold = fold
    const c = Math.cos(fold)
    const s = Math.sin(fold)
    nearHand.palm.position.set(ex + (wx - ex) * c - (wy - ey) * s, ey + (wx - ex) * s + (wy - ey) * c, wz)
    bendArm(p, rest, weights, [ex, ey], fold)
    armGeometry.computeVertexNormals()
    join(armGeometry, relative(nearShoulder, hip), [0.087, 0.086, 0.079], 0.82)
    armGeometry.attributes.normal.needsUpdate = true
  }
  pose(0)
  w.animate.push(pose)
  return { root, feet, mouth, hand, cue: [period, 8.64], gesture: [period, 9.45] }
}
