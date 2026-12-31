import { fitProfile } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D, Vector3 } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const pelvis = [0.137, 0.359, -0.009]
const atlas = [1508.2, 213.3]
const neck = [-0.157, 0.752, -0.014]
const shoulder = [-0.145, 0.583, 0.103]
const elbow = [-0.309, 0.344, 0.167]
const wrist = [-0.546, 0.536, 0.159]
const farShoulder = [-0.111, 0.596, -0.092]
const farWrist = [0.071, 0.352, -0.224]
const spot = (x, p, d) => Math.exp(-(((x - p) / d) ** 2))
const from = (point, pivot) => point.map((value, i) => value - pivot[i])
const deepest = color(0x221815)
const clay = color(0x634433)
const russet = color(0xb75b3e)
const amber = color(0xcb8553)
const bone = color(0xe6c7a2)
const lime = color(0xe9dfbe)

function pigment(x, y, z, warmth = 0, ochre = 0, flash = 0) {
  const fleck =
    0.045 * Math.sin(201 * x + 101 * y - 104 * z) + 0.035 * Math.cos(279 * x - 171 * y + 188 * z)
  const wash = 0.078 * Math.sin(19 * x + 53 * y + 29 * z) + 0.037 * Math.cos(43 * x - 66 * y)
  return deepest
    .clone()
    .lerp(clay, clamp(0.65 + wash + fleck))
    .lerp(russet, clamp(warmth + wash))
    .lerp(amber, clamp(ochre * (0.91 + 0.54 * fleck + wash)))
    .lerp(bone, clamp(flash * (0.95 + 0.6 * fleck)))
}

// Intermediate sections keep the profile marks placed on a curved skin.
function refine(stations) {
  const rows = []
  for (let i = 0; i < stations.length - 1; i++) {
    const left = stations[Math.max(i - 1, 0)]
    const a = stations[i]
    const b = stations[i + 1]
    const right = stations[Math.min(i + 2, stations.length - 1)]
    rows.push(
      a,
      a.map((value, j) => (9 * (value + b[j]) - left[j] - right[j]) / 16)
    )
  }
  rows.push(stations.at(-1))
  return rows
}

function trunk(form, sides) {
  // The painted ridge starts under the skull and falls towards the sacrum.
  // The blade and rib cage move away from that ridge on either side.
  const sections = refine([
    [0.236, 0.103, 0.198, 0.038, -0.02],
    [0.263, 0.071, 0.245, 0.089, -0.021],
    [0.292, 0.023, 0.293, 0.129, -0.02],
    [0.326, -0.009, 0.319, 0.153, -0.015],
    [0.365, -0.035, 0.314, 0.155, -0.014],
    [0.405, -0.071, 0.291, 0.138, -0.014],
    [0.452, -0.103, 0.257, 0.123, -0.013],
    [0.488, -0.134, 0.224, 0.119, -0.01],
    [0.527, -0.153, 0.188, 0.127, -0.003],
    [0.559, -0.177, 0.156, 0.142, 0.001],
    [0.594, -0.198, 0.125, 0.148, 0.005],
    [0.626, -0.195, 0.094, 0.142, 0.005],
    [0.653, -0.194, 0.063, 0.117, 0],
    [0.678, -0.183, 0.036, 0.09, -0.003],
    [0.706, -0.175, 0.008, 0.065, -0.003],
    [0.733, -0.183, -0.023, 0.05, -0.007],
    [0.748, -0.19, -0.052, 0.047, -0.009],
    [0.766, -0.193, -0.083, 0.037, -0.012],
    [0.781, -0.179, -0.109, 0.018, -0.011],
    [0.787, -0.15, -0.145, 0.002, -0.011],
  ])
  const surface = rings(
    form,
    sections.length,
    sides,
    (row, a) => {
      const [y, chest, spine, depth, centre] = sections[row]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const posterior = Math.max(c, 0)
      const blade = spot(y, 0.601 + 0.017 * s, 0.068) * spot(Math.abs(s), 0.64, 0.23) * posterior
      const ribs = spot(y, 0.52, 0.106) * spot(c, -0.46, 0.63)
      const crest = spot(y, 0.34 + 0.019 * s, 0.049) * spot(Math.abs(s), 0.52, 0.28) * posterior
      const groove = spot(s, 0, 0.19) * spot(y, 0.476, 0.186) * posterior
      const x = (spine + chest + (spine - chest) * c) / 2 + 0.025 * blade + 0.015 * crest - 0.012 * groove
      const glute = spot(y, 0.324 + 0.009 * s, 0.065) * spot(c, 0.42, 0.32)
      const clavicle = spot(y, 0.587 + 0.09 * c, 0.052) * spot(c, -0.48, 0.35)
      const width =
        depth +
        0.023 * glute +
        0.01 * clavicle +
        0.014 * blade +
        0.012 * ribs -
        0.01 * spot(y, 0.445, 0.04) * posterior
      return from([x, y + 0.017 * s * spot(y, 0.608, 0.094), centre + s * width], pelvis)
    },
    (x, y, z) => {
      const spine = x + 0.95 * y
      const stroke = spot(spine, 0.076, 0.039) * spot(y, 0.263, 0.185)
      const crest = spot(spine, 0.06, 0.057) * spot(y, 0.088, 0.069)
      const rib = spot(x, -0.181, 0.105) * spot(y, 0.188, 0.094)
      const front = clamp(z * 7 + 0.37)
      const broken = 0.88 + 0.15 * Math.sin(145 * spine - 11 * y) + 0.08 * Math.cos(45 * y)
      const crease = spot(x, -0.17, 0.061) * spot(y + 0.13 * x, 0.133, 0.013)
      const underJaw = spot(x, -0.293, 0.052) * spot(y, 0.41, 0.052)
      return pigment(
        x,
        y,
        z,
        0.19 + front * (0.59 * stroke + 0.31 * rib),
        0.61 * stroke * broken * front,
        0.13 * crest
      ).multiplyScalar(0.95 + 0.08 * front - 0.2 * crease - 0.38 * underJaw)
    }
  )
  modelTrunk(surface, sides, {
    hip: sections.findIndex((p) => p[0] >= 0.33),
    chest: sections.findIndex((p) => p[0] >= 0.581),
    reach: -0.093,
    strength: 0.63,
    front: Math.PI,
  })
  join(surface, from(shoulder, pelvis), [0.112, 0.127, 0.113], 0.43)
  join(surface, from(farShoulder, pelvis), [0.105, 0.122, 0.104], 0.86)
}

function skull(form, sides) {
  const sections = refine([
    [-0.042, -0.046, -0.012, 0.015],
    [-0.036, -0.074, 0.012, 0.029],
    [-0.023, -0.08, 0.036, 0.042],
    [-0.006, -0.079, 0.055, 0.052],
    [0.012, -0.088, 0.071, 0.057],
    [0.025, -0.095, 0.078, 0.062],
    [0.042, -0.092, 0.085, 0.066],
    [0.054, -0.103, 0.087, 0.07],
    [0.064, -0.1, 0.089, 0.073],
    [0.077, -0.09, 0.089, 0.074],
    [0.088, -0.091, 0.087, 0.075],
    [0.099, -0.095, 0.083, 0.074],
    [0.114, -0.093, 0.072, 0.068],
    [0.129, -0.083, 0.061, 0.059],
    [0.143, -0.064, 0.043, 0.046],
    [0.153, -0.045, 0.021, 0.031],
    [0.159, -0.022, -0.012, 0.007],
    [0.16, -0.018, -0.017, 0.001],
  ])
  return rings(
    form,
    sections.length,
    sides,
    (row, a) => {
      const [y, front, back, depth] = sections[row]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const nose = spot(y, 0.055, 0.02) * Math.max(0, -front - 0.088)
      const socket = spot(y, 0.086, 0.017) * spot(c, -0.7, 0.25)
      const cheek = spot(y, 0.056, 0.022) * spot(c, -0.36, 0.35)
      const temple = spot(y, 0.108, 0.047) * spot(c, -0.33, 0.32)
      return [
        (front + back + (back - front) * c) / 2 + nose * ((1 - c) / 2 - Math.max(0, -c) ** 8),
        y + 0.005 * s * spot(y, 0.101, 0.065),
        s * (depth - 0.008 * socket + 0.0075 * cheek - 0.0065 * temple) + 0.003,
      ]
    },
    (x, y, z) => {
      const hood = spot(x, -0.083 + (y - 0.101) * 0.15, 0.019) * spot(y, 0.101, 0.049)
      const ridge = spot(x, -0.098, 0.017) * spot(y, 0.068, 0.037)
      const cheek = spot(x, -0.055, 0.044) * spot(y, 0.051, 0.03)
      const lips = spot(y, 0.022, 0.018) * spot(x, -0.068, 0.035)
      const turned = clamp(0.69 + 7 * z)
      const occiput = spot(x, 0.059, 0.056) * spot(y, 0.109, 0.095)
      const brush = 0.94 + 0.12 * Math.cos(213 * x + 33 * y - 11 * z)
      return pigment(x, y, z, 0.26 + 0.65 * cheek + 0.5 * lips, 0.53 * cheek + 0.23 * hood).lerp(
        lime,
        clamp((1.39 * hood + 0.81 * ridge) * turned * brush)
      )
    }
  )
}

function features(form, surface) {
  fitProfile(surface, 0.103, 0.084, -0.006, 0.003)
  const near = surfaceSampler(surface, -0.036, 0.124)
  const opposite = surface.clone().scale(1, 1, -1)
  const far = surfaceSampler(opposite, -0.036, 0.124)
  opposite.dispose()
  const ears = (x, y, z) => pigment(x, y, z, 0.54, z > 0 ? 0.34 : 0.08, 0.06)
  const eyes = []
  for (const side of [1, -1]) {
    const depth = side === 1 ? near : far
    const p = (x, y, gap = 0) => [x, y, side * (depth(x, y, 0.05) + gap)]
    const eye = p(-0.064, 0.084, 0.0002)
    eyes.push(eye)
    form.oval(eye, [0.0138, 0.0043, 0.0031], 0x35271e, [0, -0.49 * side, -0.09], 15)
    form.curl(
      [p(-0.079, 0.083), p(-0.068, 0.088, 0.0025), p(-0.058, 0.088, 0.001), p(-0.049, 0.085)],
      [0.0005, 0.0028, 0.002, 0.0005],
      side === 1 ? 0xb3815e : 0x634c36,
      14,
      6
    )
    form.curl(
      [p(-0.078, 0.093), p(-0.062, 0.098, 0.0011), p(-0.049, 0.097), p(-0.035, 0.091)],
      [0.0005, 0.0019, 0.002, 0.0007],
      side === 1 ? 0x71563f : 0x4c3a2b,
      13,
      6
    )
    form.oval(p(0.027, 0.068, 0.001), [0.014, 0.024, 0.008], ears, [0.13 * side, 0, -0.24], 20)
    form.oval(p(0.025, 0.067, 0.007), [0.008, 0.015, 0.0024], 0x493327, [0, 0, -0.31], 16)
    form.curl(
      [p(0.02, 0.055, 0.007), p(0.031, 0.057, 0.011), p(0.034, 0.07, 0.011), p(0.029, 0.084, 0.005)],
      [0.0008, 0.0029, 0.0031, 0.001],
      ears,
      14,
      6
    )
    form.oval(
      [-0.089, 0.048, side * 0.019],
      [0.005, 0.0022, 0.0038],
      0x493027,
      [0, side * 0.48, 0.18],
      13
    )
  }
  form.oval([-0.081, 0.018, 0.003], [0.012, 0.006, 0.029], 0x2e1a17, [], 18)
  form.curl(
    [
      [-0.073, 0.023, -0.024],
      [-0.09, 0.025, -0.007],
      [-0.094, 0.024, 0.006],
      [-0.073, 0.022, 0.029],
    ],
    [0.0009, 0.0029, 0.0026, 0.0011],
    0x9a5a41,
    14,
    7
  )
  return eyes
}

const legs = [
  [
    [0.133, 0.414, 0.064, 0.022, 0.027],
    [0.144, 0.376, 0.068, 0.069, 0.049],
    [0.123, 0.329, 0.094, 0.087, 0.071],
    [0.071, 0.285, 0.126, 0.074, 0.06],
    [0.011, 0.243, 0.146, 0.061, 0.047],
    [-0.046, 0.217, 0.145, 0.042, 0.039],
    [-0.061, 0.193, 0.146, 0.037, 0.035],
    [-0.057, 0.166, 0.145, 0.035, 0.032],
    [-0.047, 0.128, 0.139, 0.041, 0.037],
    [-0.037, 0.09, 0.132, 0.029, 0.029],
    [-0.041, 0.057, 0.129, 0.024, 0.025],
    [-0.05, 0.026, 0.131, 0.023, 0.026],
    [-0.075, 0.021, 0.136, 0.021, 0.031],
    [-0.108, 0.019, 0.142, 0.018, 0.04],
    [-0.142, 0.014, 0.147, 0.014, 0.04],
    [-0.165, 0.01, 0.153, 0.007, 0.028],
  ],
  [
    [0.162, 0.415, -0.063, 0.023, 0.027],
    [0.171, 0.371, -0.076, 0.065, 0.053],
    [0.159, 0.327, -0.098, 0.082, 0.063],
    [0.127, 0.291, -0.119, 0.065, 0.054],
    [0.085, 0.246, -0.135, 0.045, 0.041],
    [0.073, 0.217, -0.145, 0.033, 0.033],
    [0.097, 0.193, -0.151, 0.035, 0.03],
    [0.142, 0.159, -0.151, 0.039, 0.038],
    [0.173, 0.123, -0.147, 0.032, 0.031],
    [0.193, 0.084, -0.14, 0.025, 0.025],
    [0.207, 0.051, -0.137, 0.022, 0.023],
    [0.207, 0.027, -0.138, 0.024, 0.026],
    [0.18, 0.022, -0.141, 0.022, 0.031],
    [0.147, 0.019, -0.146, 0.018, 0.035],
    [0.112, 0.013, -0.152, 0.013, 0.034],
    [0.092, 0.009, -0.154, 0.007, 0.026],
  ],
]

function footing(form, sides, stations, side) {
  const skin = (x, y, z) => {
    const knee = spot(y, 0.219, 0.057) * spot(x, side === 1 ? -0.074 : 0.045, 0.051)
    const heel = spot(y, 0.041, 0.05) * spot(x, side === 1 ? -0.032 : 0.206, 0.035)
    const d = clamp((z * side - 0.13) * 15 + 0.22)
    return pigment(x, y, z, 0.18 + d * 0.28 * knee, d * (0.43 * knee + 0.21 * heel)).multiplyScalar(
      0.75 + 0.18 * clamp(y * 3)
    )
  }
  const [x, , z] = stations.at(-1)
  const leg = sweep(
    form,
    refine([...stations, [x - 0.01, 0.01, z, 0.0075, 0.027], [x - 0.018, 0.01, z, 0.001, 0.002]]),
    skin,
    sides
  )
  // Keep the heel and ball against the deck with distinct toe pads.
  const position = leg.attributes.position
  for (let i = 0; i < position.count; i++) {
    // Untwist the lateral edge after the ankle turns. The outer
    // metatarsal should descend to the base of the little toe.
    const ball = side > 0 ? clamp((-position.getX(i) - 0.068) / 0.06) : 0
    const roll = Math.max(0, position.getZ(i) - z + 0.004)
    position.setY(i, Math.max(0.002, position.getY(i) - 0.39 * roll * ball))
  }
  leg.computeVertexNormals()
  join(leg, [0.136, 0.337, side * 0.054], [0.151, 0.126, 0.135], 0.87)
  for (const [i, width] of [0.0113, 0.009, 0.007, 0.0065, 0.0057].entries()) {
    const base = z + side * (-0.025 + i * 0.013)
    const length = 0.026 - i * 0.0035
    form.oval(
      [x + 0.004 + 0.003 * i, 0.008 - i * 0.0004, base],
      [length, 0.008 - i * 0.0004, width],
      skin,
      [0, 0.06 * i * side, 0],
      14
    )
    form.oval(
      [x + 0.004 - length * 0.56 + 0.003 * i, 0.015 - i * 0.0007, base],
      [0.0058 - i * 0.0006, 0.0009, width * 0.53],
      0x624b36,
      [],
      10
    )
  }
}

const closeArm = refine([
  [-0.112, 0.615, 0.052, 0.003, 0.004],
  [-0.148, 0.6, 0.097, 0.044, 0.037],
  [-0.166, 0.57, 0.122, 0.057, 0.044],
  [-0.186, 0.535, 0.141, 0.056, 0.045],
  [-0.209, 0.497, 0.153, 0.051, 0.044],
  [-0.234, 0.454, 0.166, 0.044, 0.042],
  [-0.251, 0.406, 0.173, 0.037, 0.037],
  [-0.271, 0.372, 0.172, 0.03, 0.033],
  [-0.288, 0.352, 0.171, 0.028, 0.032],
  [...elbow, 0.028, 0.032],
  [-0.334, 0.353, 0.166, 0.03, 0.03],
  [-0.366, 0.374, 0.164, 0.034, 0.031],
  [-0.399, 0.401, 0.159, 0.034, 0.03],
  [-0.428, 0.429, 0.157, 0.031, 0.028],
  [-0.458, 0.457, 0.156, 0.027, 0.024],
  [-0.492, 0.485, 0.156, 0.0215, 0.019],
  [-0.526, 0.514, 0.158, 0.016, 0.016],
  [...wrist, 0.0154, 0.014],
  [-0.552, 0.542, 0.159, 0.014, 0.013],
])
const farArm = refine([
  [-0.105, 0.613, -0.056, 0.003, 0.004],
  [...farShoulder, 0.048, 0.049],
  [-0.107, 0.558, -0.127, 0.05, 0.044],
  [-0.097, 0.511, -0.153, 0.043, 0.038],
  [-0.081, 0.467, -0.176, 0.034, 0.032],
  [-0.061, 0.424, -0.191, 0.027, 0.027],
  [-0.039, 0.394, -0.207, 0.025, 0.026],
  [-0.01, 0.382, -0.221, 0.026, 0.027],
  [0.024, 0.373, -0.226, 0.023, 0.023],
  [0.052, 0.359, -0.225, 0.018, 0.017],
  [...farWrist, 0.015, 0.014],
  [0.078, 0.348, -0.224, 0.014, 0.013],
])

function armSurface(form, sides, near) {
  const surface = sweep(
    form,
    (near ? closeArm : farArm).map(([x, y, z, r, d]) => [...from([x, y, z], pelvis), r, d]),
    (x, y, z) => {
      const front = clamp((z - 0.103) * 11)
      if (!near) return pigment(x, y, z, 0.22, 0.16 * spot(y, 0.194, 0.134))
      const cap = spot(x + (0.224 - y) * 0.54, -0.321, 0.045) * spot(y, 0.206, 0.076)
      const belly = spot(x + (0.17 - y) * 0.65, -0.364, 0.074) * spot(y, 0.122, 0.089)
      const forearm = spot(y - 0.86 * (x + 0.575), 0.107, 0.021) * spot(x, -0.56, 0.15)
      const crease = spot(y - 0.62 * (x + 0.435), 0.028, 0.011) * spot(x, -0.415, 0.072)
      const grain = 0.86 + 0.16 * Math.sin(158 * x - 98 * y + 13 * z)
      return pigment(
        x,
        y,
        z,
        0.28 + front * (0.66 * belly + 0.33 * forearm),
        front * (0.65 * cap + 0.44 * forearm),
        cap * front * 0.88 * grain
      ).multiplyScalar(1 - 0.24 * crease * front)
    },
    sides
  )
  const centre = from(near ? shoulder : farShoulder, pelvis)
  join(surface, centre, [0.112, 0.127, 0.113], near ? 0.43 : 0.86)
  return surface
}

// Round the union of the front deltoid and rib cage in bind space. Both
// surfaces receive the same displacement where they cross, which softens
// the normal field without leaving an open edge above the armpit.
function blendDeltoid(torso, arm) {
  const band = [0.137, 0.297]
  const meshes = [torso, arm]
  const depth = meshes.map((mesh) => surfaceSampler(mesh.geometry, ...band))
  const patch = 0.057
  const raised = meshes.map((mesh) => new Float32Array(mesh.geometry.attributes.position.count))
  for (const [i, mesh] of meshes.entries()) {
    const { color: dye, position } = mesh.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      const x = position.getX(j)
      const y = position.getY(j)
      const z = position.getZ(j)
      if (y < band[0] || y > band[1] || x < -0.38 || x > -0.214 || z < 0.075) continue
      const top = depth[i](x, y, NaN)
      const other = depth[1 - i](x, y, NaN)
      if (!Number.isFinite(top) || !Number.isFinite(other) || top - z > 0.02) continue
      const waist = 0.95 * spot(y, 0.216, 0.076) * spot(x, -0.305, 0.115)
      const delta = Math.abs(top - other)
      const overlap = patch * waist - delta
      if (overlap <= 0) continue
      raised[i][j] = (overlap * overlap) / (4 * patch)
      const lit = spot(x + 0.53 * (0.22 - y), -0.306, 0.072) * spot(y, 0.221, 0.083)
      const blend = pigment(x, y, z, 0.4 + 0.27 * lit, 0.62 * lit, 0.37 * lit)
      const weight = clamp(overlap * 27)
      dye.setXYZ(
        j,
        dye.getX(j) + (blend.r - dye.getX(j)) * weight,
        dye.getY(j) + (blend.g - dye.getY(j)) * weight,
        dye.getZ(j) + (blend.b - dye.getZ(j)) * weight
      )
    }
  }
  for (const [i, mesh] of meshes.entries()) {
    const { position } = mesh.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      if (raised[i][j]) position.setZ(j, position.getZ(j) + raised[i][j])
    }
    mesh.geometry.computeVertexNormals()
  }
  join(torso.geometry, from(farShoulder, pelvis), [0.105, 0.122, 0.104], 0.86)
}

function handRig(part, body, point, near, sides) {
  const skin = (x, y, z) => {
    const tendons = Math.max(spot(x + y * 0.1, -0.014, 0.0035), spot(x - y * 0.09, 0.003, 0.003))
    const phalanx = spot(y, 0.066, 0.01) + spot(y, 0.023, 0.018) * 0.4
    return pigment(
      x,
      y,
      z,
      near ? 0.49 : 0.24,
      near ? 0.2 + 0.38 * tendons : 0.18,
      near ? 0.34 * phalanx * clamp(z * 95) : 0
    )
  }
  const model = part(near ? 'Медный отблеск · поднятая ладонь' : 'Медный отблеск · дальняя ладонь')
  sweep(
    model,
    [
      [0, -0.009, 0, 0.015, 0.013],
      [0, 0.001, 0, 0.016, 0.014],
      [0.001, 0.017, 0.002, 0.021, 0.015],
      [-0.001, 0.035, 0.002, 0.026, 0.014],
      [-0.001, 0.049, 0.004, 0.027, 0.012],
      [-0.002, 0.06, 0.004, 0.023, 0.009],
      [-0.001, 0.067, 0.005, 0.017, 0.006],
      [-0.002, 0.069, 0.004, 0.001, 0.001],
    ],
    skin,
    sides
  )
  for (const [start, tip] of [
    [-0.015, -0.012],
    [-0.004, -0.002],
    [0.011, 0.011],
  ]) {
    model.curl(
      [
        [start * 0.65, 0.011, 0.0152],
        [start, 0.033, 0.0164],
        [tip, 0.054, 0.0142],
      ],
      [0.0005, 0.0015, 0.0003],
      near ? 0x9b7853 : 0x60442f,
      12,
      6
    )
  }
  const palm = mount(model, body, from(point, pelvis))
  const digits = []
  for (const [i, x, y, length, widen] of [
    [0, 0.019, 0.054, 0.043, 0.008],
    [1, 0.0055, 0.061, 0.045, 0.003],
    [2, -0.008, 0.061, 0.038, -0.002],
    [3, -0.0205, 0.054, 0.03, -0.006],
  ]) {
    const digit = part(`Медный отблеск · ${near ? 'ближний' : 'дальний'} палец ${i + 2}`)
    const width = 0.0071 - 0.0007 * i
    digit.curl(
      [
        [0, -0.007, 0],
        [widen * 0.24, length * 0.32, 0.002],
        [widen * 0.79, length * 0.75, -0.002],
        [widen, length * 0.92, -0.008],
        [widen * 0.94, length, -0.013],
      ],
      [width, width * 0.92, width * 0.79, width * 0.73, 0.002],
      skin,
      15,
      9
    )
    digit.oval(
      [widen, length * 0.88, -0.0014],
      [width * 0.59, 0.0063 - 0.0006 * i, 0.00135],
      near ? 0xbc9575 : 0x7d5c45,
      [-0.32, 0, -0.12],
      11
    )
    digits.push(mount(digit, palm, [x, y, 0.004]))
  }
  const thumbModel = part(
    near ? 'Медный отблеск · ближний большой палец' : 'Медный отблеск · дальний большой палец'
  )
  thumbModel.curl(
    [
      [-0.006, -0.02, 0],
      [0.011, 0.002, -0.001],
      [0.022, 0.014, -0.002],
      [0.024, 0.028, -0.008],
      [0.018, 0.033, -0.012],
    ],
    [0.0105, 0.01, 0.0084, 0.0066, 0.0024],
    skin,
    16,
    9
  )
  thumbModel.oval(
    [0.024, 0.026, -0.0017],
    [0.005, 0.0065, 0.00145],
    near ? 0xbe9979 : 0x79513d,
    [-0.19, 0.16, 0.32],
    12
  )
  const thumb = mount(thumbModel, palm, [0.015, 0.024, 0])
  return { palm, digits, thumb }
}

function point(parent, name, position) {
  const object = new Object3D()
  object.position.set(...position)
  object.name = name
  parent.add(object)
  return object
}

export function copperBend(w, parent) {
  const root = new Group()
  root.name = 'Согнутый человек в медных отсветах'
  parent.add(root)
  const part = (name) => new Model(w, ...atlas, name)
  const sides = w.cpu ? 14 : 28
  const torso = part('Медный отблеск · корпус')
  trunk(torso, w.cpu ? 26 : 56)
  const body = mount(torso, root, pelvis)

  const feet = legs.map((stations, i) => {
    const leg = part(i === 0 ? 'Медный отблеск · ближняя опора' : 'Медный отблеск · дальняя опора')
    footing(leg, sides, stations, i === 0 ? 1 : -1)
    const mesh = mount(leg, root, [0, 0, 0])
    const [x, , z] = stations.at(-2)
    return point(mesh, i === 0 ? 'Ближняя опора' : 'Дальняя опора', [x, 0, z])
  })

  const profile = part('Медный отблеск · профиль')
  const surface = skull(profile, w.cpu ? 30 : 62)
  const sockets = features(profile, surface)
  const head = mount(profile, body, from(neck, pelvis))
  const irises = sockets.map(([x, y, z], i) => {
    const side = i ? -1 : 1
    const eye = part(i ? 'Медный отблеск · дальний глаз' : 'Медный отблеск · ближний глаз')
    eye.oval([0, 0, 0], [0.0042, 0.0032, 0.002], 0x8a6546, [0, -0.48 * side, 0], 12)
    eye.oval([-0.0005, 0, 0.0014 * side], [0.0018, 0.0022, 0.001], 0x30231b, [], 10)
    return mount(eye, head, [x - 0.004, y, z + 0.0026 * side])
  })
  const lowerLip = part('Медный отблеск · нижняя губа')
  lowerLip.curl(
    [
      [-0.071, -0.01, -0.025],
      [-0.086, -0.011, -0.009],
      [-0.089, -0.01, 0.008],
      [-0.071, -0.009, 0.028],
    ],
    [0.0008, 0.0033, 0.003, 0.0008],
    0xa1694f,
    16,
    7
  )
  const jaw = mount(lowerLip, head, [0, 0.026, 0])
  const mouth = point(jaw, 'Дыхание согнутого человека', [-0.093, -0.005, 0.003])

  const upper = part('Медный отблеск · согнутая рука')
  armSurface(upper, sides, true)
  const arm = mount(upper, body, [0, 0, 0])
  blendDeltoid(body, arm)
  const behind = part('Медный отблеск · дальняя рука')
  armSurface(behind, sides, false)
  mount(behind, body, [0, 0, 0])
  const near = handRig(part, body, wrist, true, sides)
  const far = handRig(part, body, farWrist, false, sides)
  const hand = point(near.palm, 'Середина поднятой кисти', [0, 0.039, 0.003])
  far.palm.rotation.set(0.31, 0.115, -1.81)
  for (const [i, digit] of far.digits.entries()) digit.rotation.x = -0.65 - 0.12 * i
  far.thumb.rotation.set(-0.43, 0, 0.27)

  const vertices = arm.geometry.attributes.position
  vertices.setUsage(DynamicDrawUsage)
  const rest = vertices.array.slice()
  const weights = new Float32Array(closeArm.length)
  for (let row = 17; row < closeArm.length; row++) weights[row] = clamp((row - 16) / 12)
  const [ex, ey] = from(elbow, pelvis)
  const [wx, wy, wz] = from(wrist, pelvis)
  const target = new Vector3()
  let previousFold
  function pose(time, eye) {
    const t = ((time % period) + period) % period
    const breath = 0.008 * Math.sin((3 * TAU * t) / period) + 0.004 * Math.sin((5 * TAU * t) / period)
    const listen = pulse(t, 5.14, 5.87, 6.26, 7.08)
    const air = pulse(t, 5.86, 6.2, 6.32, 6.83)
    const raise = pulse(t, 6.55, 7.24, 7.51, 8.56)
    const fingers = pulse(t, 6.89, 7.35, 7.63, 8.42)
    let gaze = 0
    let toward = 0
    if (eye && t > 15.26 && t < 16.96) {
      target.copy(eye)
      root.worldToLocal(target)
      if (target.z > 0.35 && target.lengthSq() < 13) {
        gaze = pulse(t, 15.26, 15.68, 16.19, 16.96)
        toward = clamp(Math.atan2(target.z, -target.x) - 0.18, -0.17, 0.66)
      }
    }
    body.rotation.set(
      0.016 * listen,
      0.058 * listen + 0.042 * gaze,
      breath - 0.026 * listen + 0.015 * raise
    )
    head.rotation.set(
      -0.048 * listen + 0.064 * gaze,
      0.12 + 0.49 * listen + toward * gaze,
      0.266 - 0.084 * listen + 0.11 * gaze
    )
    jaw.rotation.z = 0.091 * air
    for (const [i, iris] of irises.entries())
      iris.position.x = sockets[i][0] - 0.004 + 0.004 * listen + 0.0048 * gaze
    for (const [i, digit] of near.digits.entries()) {
      digit.rotation.set(
        -0.13 - 0.16 * i + (0.23 + 0.072 * i) * fingers,
        (1.5 - i) * 0.1 * fingers,
        0.014 * i
      )
    }
    near.thumb.rotation.set(-0.08 + 0.19 * fingers, 0.09 * fingers, -0.29 + 0.22 * fingers)

    const fold = -0.14 * raise + 0.044 * listen
    near.palm.rotation.set(-0.12 - 0.16 * raise, 0.025 + 0.22 * raise, 0.916 + fold + 0.051 * fingers)
    if (fold === previousFold) return
    previousFold = fold
    const c = Math.cos(fold)
    const s = Math.sin(fold)
    near.palm.position.set(ex + (wx - ex) * c - (wy - ey) * s, ey + (wx - ex) * s + (wy - ey) * c, wz)
    for (let row = 17; row < closeArm.length; row++) {
      const c = Math.cos(fold * weights[row])
      const s = Math.sin(fold * weights[row])
      for (let j = 0; j < sides; j++) {
        const i = row * sides + j
        const x = rest[i * 3] - ex
        const y = rest[i * 3 + 1] - ey
        vertices.setXY(i, ex + x * c - y * s, ey + x * s + y * c)
      }
    }
    vertices.needsUpdate = true
    arm.geometry.computeVertexNormals()
    join(arm.geometry, from(shoulder, pelvis), [0.112, 0.127, 0.113], 0.43)
  }
  pose(0)
  w.animate.push(pose)
  return { root, feet, mouth, hand, cue: [period, 6.2], gesture: [period, 7.24] }
}
