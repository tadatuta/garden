import { nativeHead } from './nativeHead.js'
import { casting, facialDepth } from './cast.js'
import { eye, ribbon } from './eyes.js'
import { hair } from './tresses.js'
import * as T from 'three'
import { assign, bind } from './rig.js'
import { rings, placeParts, tone, surfaceSampler } from './sculpt.js'
import { color, clamp } from '../paint.js'
import { teal, gold } from './art.js'

export const skins = [0xecd5b7, 0xe1c29e, 0xf0dcc1, 0x794831, 0xb6815c, 0xb6997d]
const shades = [0x956b40, 0x61402b, 0xae824a, 0x35261e, 0x493124, 0x6e6250]
// Stable differences between the sitters, including profile and face length.
const profiles = [
  // jaw, cheek, brow, lower face, bridge, hair
  [0.91, 1.014, 1, 1.04, 0.04, 2.43],
  [1.083, 0.998, 0.988, 1.027, 0.003, 0.627],
  [0.942, 0.967, 1.012, 0.943, -0.015, 1.65],
  [1.122, 1.046, 0.985, 1.092, 0.021, 0.26],
  [1.041, 1.022, 1.011, 1.042, -0.017, 0.71],
  [0.932, 1.038, 0.979, 0.958, 0.014, 0.47],
]
// Tile 199. The three-quarter heads and the dark profile differ most at
// the jaw hinge, the breadth of the nasal wings and the line of the lips.
// Measurements are fractions of the head radius, in the local face frame.
const modelling = [
  // jaw angle, chin width, cheek pad, nasal breadth, lip fullness, corner height
  [0.043, 0.087, 0.032, 0.94, 0.85, -0.012],
  [0.062, 0.041, 0.018, 1.04, 0.78, -0.023],
  [0.031, 0.105, 0.043, 0.96, 0.92, -0.008],
  [0.049, 0.042, 0.026, 1.28, 1.17, -0.019],
  [0.057, 0.076, 0.016, 1.13, 0.96, -0.003],
  [0.027, 0.063, 0.012, 1, 0.81, -0.031],
]
const bump = (x, y) => Math.exp(-x * x - y * y)
// Slices from chin to crown. The profile changes across the temples,
// the cheekbones and the plane beside the mouth.
const stations = [
  [-0.96, 0, 0, 0.36],
  [-0.917, 0.21, 0.25, 0.251],
  [-0.831, 0.315, 0.44, 0.126],
  [-0.685, 0.429, 0.574, 0.049],
  [-0.56, 0.515, 0.634, 0.012],
  [-0.49, 0.545, 0.66, 0.003],
  [-0.422, 0.566, 0.678, -0.009],
  [-0.376, 0.58, 0.688, -0.021],
  [-0.344, 0.593, 0.702, -0.033],
  [-0.322, 0.608, 0.705, -0.033],
  [-0.302, 0.616, 0.71, -0.036],
  [-0.273, 0.626, 0.717, -0.039],
  [-0.241, 0.636, 0.724, -0.042],
  [-0.193, 0.655, 0.734, -0.047],
  [-0.129, 0.668, 0.745, -0.051],
  [-0.05, 0.671, 0.758, -0.062],
  [0.034, 0.665, 0.755, -0.069],
  [0.114, 0.662, 0.762, -0.063],
  [0.202, 0.681, 0.784, -0.046],
  [0.32, 0.686, 0.781, -0.045],
  [0.48, 0.655, 0.74, -0.052],
  [0.64, 0.59, 0.664, -0.065],
  [0.789, 0.494, 0.541, -0.074],
  [0.899, 0.342, 0.36, -0.09],
  [0.964, 0.188, 0.196, -0.092],
  [1, 0.006, 0.006, -0.09],
]
// A quadratic spline through the profile softens the plane changes on
// the cheek while preserving the smaller, separately sculpted features.
const rawCranium = stations.flatMap((row, i) => {
  const a = stations[i - 1] ?? row,
    b = stations[i + 1] ?? row
  return [0, 1 / 3, 2 / 3].map((t) =>
    row.map((v, k) => v + 0.5 * (a[k] - v) * (1 - t) ** 2 + 0.5 * (b[k] - v) * t * t)
  )
})
// Fair the profile in height, independent of the much tighter spacing
// chosen for the nostrils. This keeps the cheeks smooth across those rows.
const silhouette = [0, 1, 2, 3, 4, 7, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map(
  (i) => stations[i]
)
const cranium = rawCranium.map((row) => {
  const y = row[0]
  if (y === rawCranium[0][0]) return stations[0]
  if (y <= -0.685 || y >= 0.114) return row
  const i = silhouette.findIndex((s) => s[0] >= y)
  const [a, b, c, d] = silhouette.slice(i - 2, i + 2)
  const h = c[0] - b[0],
    t = (y - b[0]) / h
  return b.map(
    (v, j) =>
      v +
      (c[j] - v) * t * t * (3 - 2 * t) +
      h * t * (1 - t) * (((1 - t) * (c[j] - a[j])) / (c[0] - a[0]) - (t * (d[j] - v)) / (d[0] - b[0]))
  )
})
// Carry the same layer of paint across the articulated rims. In the panel
// Eve's closed eye is one dark stroke over pale ivory. Adam's iris sits in
// a small wedge of warm white against the shadow of his lifted brow.
function edenGlaze(m, start, k, slot) {
  const eve = k === 2
  const glaze = color(eve ? 0xf5ebce : 0xf3e3b7)
  const tint = new T.Color()
  const eye = color(0x332811)
  const lip = color(eve ? 0x955f3e : 0xae7141)
  const brow = color(eve ? 0xe4d7ad : 0xbd9c56)
  for (const g of m.shapes.slice(start)) {
    const { position: p, color: c, joints } = g.attributes
    const role = joints?.getY(0) - slot
    const orbit = role === 4 || role === 5
    const lid = orbit && g.type === 'PlaneGeometry'
    const mouth = role === 7 && g.name !== 'Mouth lining'
    const face = !!g.userData.nativeHead
    // Set the iris just inside the upper lid. The slight recession
    // matters in profile where a circular edge can break the lash line.
    if (!eve && (role === 2 || role === 3)) g.translate(0, -0.004, -0.006)
    if (!face && !(role >= 2 && role <= 7)) continue
    for (let i = 0; i < p.count; i++) {
      tint.fromBufferAttribute(c, i)
      if (lid) {
        // Sink the part of the moving strip away from the lashes into
        // the socket. Preserve the aperture and the full blink travel.
        const edge = Math.floor(i / (g.parameters.widthSegments + 1)) / g.parameters.heightSegments
        p.setZ(i, p.getZ(i) - edge * edge * (role === 5 ? 0.108 : 0.04))
      }
      if (face || lid) {
        const u = Math.abs(p.getX(i)),
          y = p.getY(i)
        const cheek = bump((u - 0.39) / 0.235, (y + 0.226) / 0.165)
        const neck = bump((y + 0.64) / 0.35, 0)
        const light = eve ? 0.57 + 0.16 * cheek : 0.28 + 0.24 * neck
        tint.lerp(glaze, lid ? (eve ? 0.46 : 0.17) : light)
        tint.r *= eve ? 0.979 : 1.048
        tint.g *= eve ? 1.052 : 1.1
        tint.b *= eve ? 1.08 : 1.03
      } else if (role === 2 || role === 3) {
        if (!eve && tint.r < 0.72) tint.lerp(eye, 0.59)
      } else if (role === 6) {
        tint.lerp(brow, eve ? 0.88 : 0.69)
      } else if (mouth) {
        if (tint.r < 0.55) tint.lerp(lip, 0.68)
        else tint.lerp(glaze, eve ? 0.64 : 0.48)
      } else if (orbit && tint.r > 0.47) {
        tint.lerp(glaze, 0.34)
      } else continue
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
  }
}

// Refit the soft orbital normals after the sitter has moved the vertices
// and recomputed the strip normals. Keep the eyelash edge in relief.
export function softenLid(g, face) {
  const { position, normal, joints } = g.attributes
  const role = joints.getY(0) - face.slot
  if ((role !== 4 && role !== 5) || g.type !== 'PlaneGeometry') return
  const orbital = new T.Vector3(),
    n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const edge = Math.floor(i / (g.parameters.widthSegments + 1)) / g.parameters.heightSegments
    orbital.fromBufferAttribute(position, i).applyMatrix4(face.inverse)
    orbital.y *= 0.18
    orbital.transformDirection(face.frame)
    n.fromBufferAttribute(normal, i)
    if (n.dot(orbital) < 0) orbital.negate()
    n.lerp(orbital, 0.47 + 0.51 * Math.sqrt(edge)).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
}

function features(m, k, c, wig, hero, slot, longHair, sitter, eden, model, form) {
  const [mandible, cheeks, temples, length, bridge] = profiles[k]
  const [angle, chinWidth, pad, breadth, lipHeight, cornerHeight] = modelling[k]
  const fullness = m.berry ? 1.33 : lipHeight
  const shade = color(c),
    pale = k === 0 || k === 2
  const complexion = (x, y, z) => {
    const u = Math.abs(x),
      front = clamp(z * 2)
    const cheek = front * bump((u - 0.381) / 0.213, (y + 0.225) / 0.19)
    const shadeEye = front * bump((u - 0.255) / 0.209, (y - 0.051) / 0.119)
    const highlight = front * bump(x / 0.327, (y - 0.332) / 0.412)
    const jaw = clamp((-y - 0.468) * 1.2)
    const dye = shade
      .clone()
      .lerp(color(0xb84b2c), (eden ? 0.119 : 0.105) * cheek)
      .lerp(color(0xc4875c), front * 0.17 * bump((u - 0.443) / 0.103, (y + 0.372) / 0.108))
      .lerp(color(0x69332a), front * 0.135 * bump((u - 0.26) / 0.184, (y - 0.127) / 0.041))
      .lerp(color(0xb86842), 0.261 * front * bump(u / 0.129, (y + 0.29) / 0.091))
      .lerp(color(0x914132), 0.206 * front * bump(u / 0.177, (y + 0.498) / 0.087))
      .lerp(color(0x834735), 0.182 * front * bump((u - 0.154) / 0.094, (y + 0.291) / 0.087))
      .lerp(color(0xb15942), 0.19 * front * bump((u - 0.286) / 0.215, (y + 0.054) / 0.061))
      .lerp(color(0x783120), 0.285 * front * bump((u - 0.071) / 0.056, (y + 0.313) / 0.026))
      .lerp(color(0x744133), 0.162 * front * bump((u - 0.265) / 0.249, (y + 0.092 - 0.17 * u) / 0.038))
      .lerp(color(0x5e3829), 0.111 * front * bump((u - 0.532) / 0.14, (y - 0.18) / 0.347))
      .multiplyScalar(
        1 -
          0.204 * shadeEye +
          0.088 * highlight +
          0.071 * front * bump((u - 0.369) / 0.176, (y + 0.132) / 0.077) +
          0.076 * front * bump((x - 0.032) / 0.151, (y + 0.715) / 0.081) -
          0.031 * front * bump((u - 0.422) / 0.126, (y + 0.471) / 0.164) -
          0.079 * front * bump((u - 0.161 + 0.32 * (y + 0.308)) / 0.039, (y + 0.391) / 0.125) +
          0.039 * front * bump((u - 0.044) / 0.014, (y + 0.407) / 0.055) -
          0.16 * jaw +
          0.132 * front * bump(x / 0.047, (y + 0.129) / 0.206) -
          0.173 * front * bump(x / 0.168, (y + 0.357) / 0.038) -
          0.123 * front * bump(x / 0.185, (y + 0.568) / 0.052)
      )
    if (sitter && front > 0) {
      // Broken light under the lower lid, on the short plane of the
      // cheek, across the ridge of the nose and the chin. The ochre
      // half-tone at the temple turns around the side of the skull.
      const socket = bump((u - 0.264) / 0.199, (y - 0.06 - 0.053 * x) / 0.113)
      const trough = bump((u - 0.237) / 0.134, (y + 0.087 + 0.18 * (u - 0.25)) / 0.027)
      const plane = bump((u - 0.347) / 0.151, (y + 0.165 - 0.29 * (u - 0.35)) / 0.076)
      const hollow = bump((u - 0.421) / 0.13, (y + 0.344) / 0.165)
      const temple = bump((u - 0.54) / 0.119, (y - 0.163) / 0.24)
      const bone = bump((x + 0.018) / 0.044, (y + 0.14) / 0.135)
      const nostril = bump((u - 0.073) / 0.049, (y + 0.319) / 0.021)
      const fold = bump((u - 0.162 + 0.39 * (y + 0.33)) / 0.032, (y + 0.399) / 0.099)
      const corner = bump((u - 0.184) / 0.042, (y + 0.491) / 0.046)
      const ochre = front * (0.21 * temple + 0.13 * hollow + 0.27 * socket + 0.14 * fold)
      dye.lerp(color(0x643818), ochre)
      const ink = 0.12 * trough + 0.29 * nostril + 0.17 * corner
      dye.multiplyScalar(1 + front * (0.107 * plane + 0.08 * bone - ink))
    }
    if (!eden && front > 0) {
      // A short pale stroke along the lower orbit, fading into the
      // cooler turn of the cheek. Leave the red lake to the moving flush.
      const rim = bump((u - 0.257) / 0.136, (y + 0.055 - 0.12 * (u - 0.25)) / 0.028)
      const arch = bump((u - 0.407) / 0.158, (y + 0.136 - 0.31 * (u - 0.36)) / 0.086)
      const turn = bump((u - 0.491) / 0.135, (y + 0.29) / 0.249)
      const chin = bump((x + 0.036) / 0.168, (y + 0.693 + 0.16 * x) / 0.063)
      const side = bump((u - 0.115 * breadth) / 0.056, (y + 0.232) / 0.15)
      dye.lerp(color(0x766945), 0.125 * front * turn)
      dye.multiplyScalar(1 + front * (0.094 * rim + 0.086 * arch + 0.071 * chin - 0.078 * side))
    }
    if (eden) {
      // Thin verdaccio at the temples, red lake at the wings of the
      // nose and cheeks. These colours turn with the underlying face.
      const temple = bump((u - 0.547) / 0.132, (y - 0.078) / 0.354)
      const orbit = bump((u - 0.257) / 0.179, (y - 0.078) / 0.075)
      const plane = bump((u - 0.35) / 0.192, (y + 0.181 - 0.12 * (u - 0.35)) / 0.129)
      const rim = bump((u - 0.21) / 0.118, (y + 0.058) / 0.031)
      const tip = bump(x / 0.096, (y + 0.283) / 0.063)
      const umber = k === 0 ? 0.14 : k === 1 ? 0.036 : 0.022
      dye
        .lerp(color(0xa57650), umber)
        .lerp(color(0x787251), front * (0.21 * temple + 0.057 * orbit + 0.115 * rim))
        .lerp(color(0xcb6c54), front * ((k === 2 ? 0.044 : 0.107) * plane + 0.1 * tip))
        .multiplyScalar(1 + front * (0.04 * plane + 0.045 * tip + 0.07 * orbit))
    }
    if (m.berry) {
      const plane = bump((u - 0.32) / 0.45, (y + 0.158) / 0.33)
      dye.lerp(color(0xf1ecd4), 0.62 * front * plane)
      dye.lerp(color(0x74775d), 0.105 * front * bump(x / 0.183, (y + 0.608) / 0.047))
    }
    return dye
  }
  const face = rings(
    m,
    cranium.length,
    eden ? (m.world?.cpu ? 108 : 156) : hero ? 96 : m.world?.cpu ? 64 : 82,
    (j, t) => {
      // Spend more of the profile on the bridge of the nose and the lips.
      t -= 0.725 * Math.sin(t)
      const [y, rx, rz, cz] = cranium[j],
        x =
          Math.sin(t) *
          rx *
          (1 +
            (mandible - 1) * T.MathUtils.smoothstep(-y, 0.24, 0.87) +
            (cheeks - 1) * bump(y / 0.241, 0) +
            (temples - 1) * clamp(y * 3)),
        u = Math.abs(x)
      const front = Math.max(0, Math.cos(t)),
        a = (u - 0.26) / 0.176
      let z = cz + Math.cos(t) * rz
      z +=
        front *
        (0.032 * bump(a, (y - 0.182) / 0.075) -
          0.054 * bump(a, (y - 0.041) / 0.084) +
          0.024 * bump((u - 0.378) / 0.215, (y + 0.173) / 0.208) +
          0.061 * bump(x / 0.26, (y + 0.465) / 0.152) +
          0.057 * bump(x / 0.247, (y + 0.751) / 0.127) +
          (0.119 + bridge) * bump(x / 0.081, (y + 0.158) / 0.227) +
          0.088 * bump(x / 0.091, (y + 0.259) / 0.084) +
          0.079 * bump((u - 0.081) / 0.057, (y + 0.28) / 0.056))
      z +=
        front *
        (0.015 * bump((u - 0.039) / 0.022, (y + 0.405) / 0.068) -
          0.02 * bump(x / 0.122, (y + 0.586) / 0.045))
      z +=
        front *
        (0.026 * bump(x / 0.101, (y - 0.12) / 0.196) -
          0.011 * bump((u - 0.174 + 0.38 * (y + 0.374)) / 0.035, (y + 0.34) / 0.11) +
          0.013 * bump((u - 0.248) / 0.15, (y + 0.053) / 0.043) -
          0.024 * bump((u - 0.205) / 0.043, (y + 0.491) / 0.073) +
          0.034 * bump(x / 0.219, (y + 0.715) / 0.113))
      z +=
        front *
        (0.006 * bump((u - 0.384) / 0.11, (y + 0.12) / 0.047) -
          0.018 * bump((u - 0.428) / 0.151, (y + 0.426) / 0.14) -
          0.011 * bump((u - 0.14 + 0.33 * (y + 0.302)) / 0.033, (y + 0.379) / 0.101) +
          0.012 * bump((u - 0.142) / 0.062, (y - 0.167) / 0.066))
      // Broad malar plane, tear trough and the wings of the nose. Anchor
      // these in the same surface as the lips so the profile survives a turn.
      const tear = bump((u - 0.224) / 0.135, (y + 0.058 + 0.15 * (u - 0.24)) / 0.035)
      const wing = bump((u - 0.094) / 0.048, (y + 0.283) / 0.041)
      z +=
        front *
        (0.019 * wing -
          0.012 * tear +
          0.023 * bump(x / 0.069, (y + 0.274) / 0.05) -
          0.017 * bump((u - 0.069) / 0.033, (y + 0.317) / 0.021) +
          0.008 * bump((u - 0.33) / 0.155, (y + 0.186) / 0.137) -
          0.012 * bump((u - 0.408) / 0.127, (y + 0.47) / 0.161))
      // The nasal root is broader than the tip. Roll the side planes
      // into the orbit, then tuck the wings under the descending bridge.
      // The corner of the jaw stays behind the plane of the mouth.
      let jaw = 1
      if (sitter) {
        const long = k === 1 || k === 5
        const root = bump(x / 0.131, (y + 0.036) / 0.205)
        const tip = bump(x / 0.086, (y + 0.282) / 0.07)
        const wingRoot = bump((u - 0.141) / 0.031, (y + 0.284) / 0.049)
        const column = bump(x / 0.033, (y + 0.325) / 0.045)
        const mouth = bump(x / 0.201, (y + 0.475) / 0.125)
        const cheek = bump((u - 0.355) / 0.19, (y + 0.181 - 0.231 * (u - 0.355)) / 0.101)
        const temple = bump((u - 0.542) / 0.141, (y - 0.151) / 0.241)
        const under = bump((u - 0.425) / 0.153, (y + 0.361) / 0.176)
        const chin = bump(x / 0.182, (y + 0.765) / 0.119)
        z +=
          front *
          (0.022 * root +
            (long ? 0.018 : -0.018) * tip -
            0.012 * wingRoot +
            0.034 * column +
            0.013 * mouth +
            0.012 * cheek -
            0.011 * temple -
            (pale ? 0.007 : 0.022) * under +
            0.018 * chin)
        jaw -= (pale ? 0.078 : 0.045) * T.MathUtils.smoothstep(-y, 0.31, 0.789)
      }
      if (!eden) {
        // The mandibular angle is behind the mouth. Round the underside
        // of the chin without widening the lips. Carry the cheek pad
        // obliquely from below the orbit down to the corner of the mouth.
        const hinge = bump((y + 0.535) / 0.223, (z + 0.037) / 0.367)
        jaw += angle * hinge + chinWidth * bump((y + 0.808) / 0.131, (z - 0.298) / 0.431)
        if (front > 0) {
          const cheek = bump((u - 0.326) / 0.189, (y + 0.344 - 0.38 * (u - 0.33)) / 0.189)
          const muzzle = bump(x / 0.252, (y + 0.569) / 0.145)
          const nasal = bump(x / (0.117 * breadth), (y + 0.093) / 0.141)
          const tip = bump(x / 0.093, (y + 0.279) / 0.072)
          const wings = bump((u - 0.102) / 0.065, (y + 0.274) / 0.052)
          const base = bump(x / 0.039, (y + 0.325) / 0.041)
          z +=
            front *
            (pad * cheek +
              0.024 * muzzle -
              0.009 * nasal -
              (0.033 + 0.033 * (breadth - 1)) * tip +
              0.072 * (breadth - 1) * wings +
              0.016 * base)
        }
      }
      if (eden) {
        // The panel shows a straight, projecting profile on the left,
        // a shorter rounded chin on the right, and a broad, bearded jaw.
        const lower = T.MathUtils.smoothstep(-y, 0.22, 0.8)
        const nasal = bump(x / 0.1, (y + 0.206) / 0.185)
        const alar = bump((u - 0.095) / 0.048, (y + 0.282) / 0.054)
        const chin = bump(x / 0.29, (y + 0.748) / 0.168)
        const cheek = bump((u - 0.41) / 0.152, (y + 0.275) / 0.196)
        // The three otherwise very similar profiles have distinct planes:
        // long straight bridge, upturned profile and a small round chin.
        jaw += [0.193, 0.064, 0.092][k] * lower
        const brow = bump((u - 0.268) / 0.235, (y - 0.167) / 0.13)
        const hollow = bump((u - 0.376) / 0.17, (y + 0.32) / 0.18)
        const point = bump(x / 0.16, (y + 0.274) / 0.082)
        const lip = bump(x / 0.28, (y + 0.51) / 0.118)
        z +=
          front *
          (-0.021 * brow +
            0.028 * hollow +
            [0.007, -0.033, -0.017][k] * point +
            [0.009, 0.023, 0.014][k] * lip)
        jaw += (k === 2 ? 0.026 : -0.023) * bump(y / 0.19, 0)
        z +=
          front *
          ([0.005, 0.007, -0.041][k] * nasal +
            [0.008, 0.02, 0.002][k] * alar +
            [0.003, -0.027, -0.01][k] * chin +
            [0.005, -0.005, 0.008][k] * cheek)
      }
      const asymmetry = 0.008 * Math.sin(1.54 * k + y * 4) * front
      // The listener rests both temples between the palms. Preserve
      // the compressed outline and transfer the central planes only.
      const free = m.heldCheeks ? 1 - T.MathUtils.smoothstep(u, 0.26, 0.436) : 1
      if (model && !eden) {
        // Soften the transition from the plane of the cheek to the
        // chin. The shallow half-tone in the panel has no deep furrow.
        const pad = bump((u - 0.36) / 0.23, (y + 0.364) / 0.218)
        const lower = bump((y + 0.564) / 0.284, 0)
        jaw += (model.feminine ? 0.112 : 0.047) * lower * free
        z +=
          free *
          front *
          ((model.feminine ? 0.034 : 0.014) * pad - 0.026 * bump(x / 0.132, (y + 0.23) / 0.204))
      }
      z = T.MathUtils.lerp(z, facialDepth(model, x, y, z), free)
      if (eden && !m.classic) {
        const chin = T.MathUtils.smoothstep(-y, 0.29, 0.93)
        const nose = bump(x / 0.154, (y + 0.26) / 0.133)
        const lip = bump(x / 0.193, (y + 0.48) / 0.101)
        const plane = bump((u - 0.39) / 0.185, (y + 0.22) / 0.125)
        z +=
          front *
          ([0.019, 0.037, -0.016][k] * nose +
            [0.062, 0.009, 0.029][k] * lip -
            [0.041, 0.017, 0.009][k] * plane)
        if (k === 2) {
          z += 0.059 * front * chin
          jaw -= 0.168 * chin
        }
      }
      const taper = eden && !m.classic && k === 2 ? T.MathUtils.smoothstep(-y, 0.61, 0.96) : 0
      return [
        x * jaw + asymmetry - 0.066 * taper,
        y + Math.min(0, y + 0.535) * (length - 1) + 0.013 * x + 0.091 * taper,
        z,
      ]
    },
    complexion
  )
  if (!m.classic) nativeHead(face, form)
  const first = m.shapes.length - 1
  if (eden) {
    // Register the original crop in the resting view. A normal mask
    // stops the pigment before it can wrap onto the opposite cheek.
    const [cx, cy, sx, sy, width, height] = [
      [381, 342, 282, 306, 720, 838],
      [304, 280, 228, 226, 610, 650],
      [291, 333, 266, 268, 696, 742],
    ][k]
    const { position: p, normal: n } = face.attributes
    const uv = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    const rot = new T.Euler(...m.faces.at(-1).angles, 'YXZ')
    const axis = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      const { x, y } = axis.fromBufferAttribute(p, i).applyEuler(rot)
      const nz = axis.fromBufferAttribute(n, i).applyEuler(rot).z
      const side = axis.fromBufferAttribute(p, i).z
      const weight = T.MathUtils.smoothstep(nz, 0.03, 0.57) * T.MathUtils.smoothstep(side, -0.11, 0.28)
      uv.setXYZ(
        i,
        (k + T.MathUtils.clamp((cx + x * sx) / width, 0.01, 0.99)) / 3,
        T.MathUtils.clamp(1 - (cy - y * sy) / height, 0.01, 0.99),
        -0.01 - 0.15 * weight
      )
    }
    face.setAttribute('art', uv)
  }
  if (k < 3 && !hero) {
    m.wash(
      face,
      [
        [770, 774, 15, 23],
        [785, 767, 14, 22],
        [800, 766, 14, 22],
      ][k],
      0.039
    )
  }
  const couple = eden && !m.classic && (k === 1 || k === 2)
  const forehead = surfaceSampler(face, -0.12, couple && k === 2 ? 0.46 : 0.287)
  const nose = surfaceSampler(face, -0.36, -0.22)
  for (const d of [-1, 1]) {
    const rim = [
      [0.027, -0.326],
      [0.059, -0.313],
      [0.087, -0.308],
      [0.111, -0.314],
      [0.137, -0.287],
      [0.141, -0.257],
    ].map(([u, y]) => [u * d, y, nose(u * d, y, 0.757)])
    m.curl(rim, [0.001, 0.008, 0.007, 0.004, 0.003, 0.0006], tone(c, 0.49), 16, 6)
    m.curl(
      rim.slice(0, 4).map(([x, y, z]) => [x, y + 0.003, z + 0.003]),
      [0.001, 0.008, 0.006, 0.001],
      couple ? (k === 2 ? 0x997048 : 0x77502c) : 0x633224,
      10,
      5
    )
    eye(m, k, c, wig, slot, d, forehead, complexion, sitter, eden)
    const upper = m.shapes.length
    // Follow the actual brow bone on each profile, including the
    // asymmetric high point. A thin root remains in contact when raised.
    for (let j = 0; j < 5; j++) {
      const path = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11,
          x = d * (0.099 + 0.402 * t)
        const h =
          0.174 +
          (0.028 + 0.012 * Math.sin(k * 7.3)) * Math.sin(t * 3.3) -
          0.032 * t * t +
          0.017 * d * Math.sin(k + 2)
        const arch = eden
          ? [0.018, 0.015, 0.064][k] * Math.sin(0.5 + t * 2.38)
          : model?.feminine
            ? 0.041 - 0.02 * t
            : 0
        const rise = couple && k === 2 ? 0.076 + 0.041 * t + 0.032 * d : 0
        const y = h + arch + rise + (j ? (0.006 * j - 0.012) * Math.sin(t * 2.55) : 0)
        return [x, y, forehead(x, y, 0.73 - 0.23 * t * t) + (j ? 0.013 : 0.004)]
      })
      m.curl(
        path,
        j ? [0.0007, 0.004, 0.004, 0.002, 0.0003] : [0.002, 0.009, 0.01, 0.006, 0.003, 0.0005],
        tone(
          eden ? [0x956f44, 0xaa8643, 0xc5ac78][k] : m.berry ? 0xe7d9b6 : wig,
          j ? 0.71 + 0.103 * j : 0.63
        ),
        24,
        7
      )
    }
    for (const g of m.shapes.slice(upper)) bind(g, slot, slot + 6, (x) => 1 - 0.64 * Math.abs(x))
    const ear = m.shapes.length
    // A returning inner ridge, separated from the concha by a narrow
    // line of shade. The lower end curls into the tragus.
    m.curl(
      [
        [0.732 * d, -0.126, 0.011],
        [0.747 * d, -0.099, -0.044],
        [0.748 * d, -0.031, -0.071],
        [0.743 * d, 0.023, -0.04],
      ],
      [0.004, 0.015, 0.017, 0.002],
      tone(c, 0.98),
      15,
      6
    )
    m.oval([0.744 * d, -0.092, 0.023], [0.014, 0.035, 0.024], tone(c, 0.93), [], 10)
    // Helix and concha of the ear.
    m.oval([d * 0.648, -0.092, -0.043], [0.095, 0.187, 0.11], c, [0.24, d * 0.18, 0], 20)
    m.oval([d * 0.727, -0.07, -0.035], [0.018, 0.119, 0.059], tone(c, 0.68), [0.2, 0, 0], 16)
    m.curl(
      [
        [d * 0.722, -0.16, 0.033],
        [d * 0.74, -0.043, 0.052],
        [d * 0.736, 0.055, -0.029],
        [d * 0.723, 0.018, -0.122],
        [d * 0.724, -0.151, -0.09],
      ],
      [0.017, 0.031, 0.027, 0.022, 0.009],
      tone(c, 1.04),
      12,
      6
    )
    // A lock passing in front of the ear presses the helix back. Keep
    // the ridge under the hair rather than flashing through on turns.
    if (longHair) for (const g of m.shapes.slice(ear)) g.translate(-0.065 * d, 0, -0.018)
  }
  // The lips meet in a fine asymmetric line. Their outer edges merge into
  // the curved muzzle, including the corners of the animated smile.
  const muzzle = surfaceSampler(face, -0.61, -0.389)
  const span = m.berry
    ? 0.165
    : eden
      ? [0.163, 0.173, 0.155][k]
      : [0.175, 0.206, 0.168, 0.215, 0.194, 0.179][k]
  const split = (t) => {
    const x = span * t
    const y = m.berry
      ? -0.505 + 0.006 * Math.cos(t * 6) - 0.022 * t * t - 0.006 * t
      : eden
        ? -0.505 +
          0.004 * Math.cos(t * 6) -
          [0.004, 0.017, 0.016][k] * t * t +
          0.009 * t +
          (k === 2 ? 0.023 : 0)
        : -0.5 + cornerHeight * t * t + 0.007 * t * Math.sin(k * 8) + 0.006 * Math.cos(t * 6)
    return [
      x,
      y,
      muzzle(x, y, 0.68) + 0.005 + (eden ? (k === 1 ? 0.001 : 0.006) : 0.013 * fullness) * (1 - t * t),
    ]
  }
  const smile = (x) => T.MathUtils.smoothstep(Math.abs(x), 0.02, span)
  if (sitter) {
    // Carry the inner mouth on both lip edges. Each row follows the
    // corner on its own side, including a grin during an intake of air.
    const lining = ribbon(
      m,
      28,
      1,
      (t, v) => {
        const [x, y, z] = split(t)
        return [x, y + (0.5 - v) * 0.009 * (1 - t * t), z - 0.004]
      },
      0x401e18
    )
    lining.name = 'Mouth lining'
    const joints = new T.BufferAttribute(new Uint8Array(lining.attributes.position.count * 3), 3)
    for (let i = 0; i < joints.count; i++) {
      const corner = smile(lining.attributes.position.getX(i))
      joints.setXYZ(i, i < 29 ? slot : slot + 8, slot + 7, Math.round(255 * corner))
    }
    lining.setAttribute('joints', joints)
  }
  for (const upper of [true, false]) {
    const pigment = color(c).lerp(
      color(upper ? 0x913b2c : 0xc45b42),
      m.berry ? (upper ? 0.39 : 0.55) : eden ? [0.55, 0.41, 0.395][k] : pale ? 0.58 : 0.52
    )
    const lip = ribbon(
      m,
      28,
      7,
      (t, v) => {
        const [x, y, z] = split(t)
        const shape = (1 - t * t) ** 0.69
        const bow = bump((Math.abs(t) - 0.33) / 0.237, 0)
        const b =
          y +
          shape * v * (eden ? [1.34, 1.02, 1.28][k] : fullness) * (upper ? 0.038 + 0.019 * bow : -0.058)
        const depth = muzzle(x, b, z - 0.03) - (eden ? 0.013 : 0.004)
        return [
          x,
          b,
          z +
            (depth - z) * v +
            shape *
              (eden ? (k === 1 ? 0.006 : 0.007) : (upper ? 0.012 : 0.017) * fullness) *
              Math.sin(Math.PI * v),
        ]
      },
      (x, y, z, i) => {
        const v = Math.floor(i / 29) / 7
        return pigment
          .clone()
          .lerp(color(c), v ** 3)
          .multiplyScalar(0.78 + 0.21 * bump(x / 0.143, 0) + 0.081 * Math.sin(v * 3))
      }
    )
    bind(lip, upper ? slot : slot + 8, slot + 7, smile)
  }
  const path = Array.from({ length: 27 }, (_, i) => split(i / 13 - 1))
  const crease = m.curl(path, [0.001, 0.006, 0.008, 0.007, 0.001], 0x623426, 30, 6)
  bind(crease, sitter ? slot : slot + 9, slot + 7, smile)
  const sheen = path
    .slice(8, 17)
    .map(([x, y, z]) => [
      x,
      y - (eden ? 0.023 : 0.022 * fullness),
      z + (couple ? -0.003 : eden ? 0.004 : 0.009 * fullness),
    ])
  bind(m.curl(sheen, [0.0002, 0.003, 0.004, 0.0002], tone(c, 1.03), 15, 5), slot + 8, slot + 7, smile)
  if (eden && k && !m.classic) edenGlaze(m, first, k, slot)
}
// Keep just the local mesh data, not the construction paths of each curl.
// A sitter can be repainted or reshaped without affecting later figures.
function copyPart(g) {
  const part = new T.BufferGeometry().copy(g)
  if (g.interior) part.interior = structuredClone(g.interior)
  return part
}

export function portrait(m, origin, k, angles, options = {}) {
  const start = m.shapes.length,
    hero = !!options.hero,
    wig = options.wig ?? shades[k],
    c = options.skin ?? skins[k]
  const form = options.form ?? m.form ?? casting(m, k === 0 || k === 2)
  const faces = (m.faces ??= [])
  const slot = hero ? 1 + 10 * faces.length : 3
  const h = options.size ?? 0.126
  const frame = new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(...angles, 'YXZ'))
    .setPosition(...origin)
  faces.push({
    family: m.classic ? undefined : form.family,
    slot,
    origin,
    h,
    angles,
    frame,
    inverse: frame.clone().invert(),
    eyeline: k % 2 ? 0.039 : 0.054,
  })
  const length = options.length ?? profiles[k][5]
  if (k < 3 && !hero) m.wing = 1
  // Only the standard crowd opts in. Custom portraits and the painted
  // Eden faces depend on their own pigments, attachments or view angle.
  const templates = options.templates
  const key =
    templates && form.family + Number(form.hero) + Number(form.feminine) + '/' + k + '/' + length
  const parts = templates?.get(key)
  if (parts) {
    for (const g of parts) m.shapes.push(copyPart(g))
  } else {
    buildHead(m, start, k, c, wig, hero, slot, length, options, form)
    if (templates) templates.set(key, m.shapes.slice(start).map(copyPart))
  }
  placeParts(m, start, origin, angles, [h * (k % 2 ? 1.014 : 0.975), h, h])
}

function buildHead(m, start, k, c, wig, hero, slot, length, options, form) {
  features(
    m,
    k,
    c,
    wig,
    hero,
    slot,
    length > 1.05,
    options.sitter,
    options.eden,
    m.classic ? null : form,
    form
  )
  const locks = m.shapes.length
  hair(m, wig, k, length, hero, options.eden)
  for (const g of m.shapes.slice(locks)) {
    bind(g, slot, hero ? 0 : 2, (_, y) => T.MathUtils.smoothstep(-y, 0.53, 2.69) * 0.79)
    if (options.eden) {
      // Store the direction of growth before the tresses are laid over
      // the shoulders. The front and back meet on the same whole turn.
      const p = g.attributes.position
      const dye = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i)
        const turn = Math.atan2(p.getX(i), p.getZ(i) + 0.057) / (2 * Math.PI)
        dye.setXYZ(i, turn, y, -0.22)
        if (k && !m.classic) {
          if (k === 1) {
            // A shorter fall at the nape clears the shoulder on the turn.
            const end = T.MathUtils.smoothstep(-y, 0.48, 1.43)
            const z = p.getZ(i)
            p.setZ(i, z - end * (0.19 + 0.22 * T.MathUtils.smoothstep(z, -0.37, 0.54)))
            p.setY(i, y + 0.08 * end)
          }
          // A few broken yellow highlights on Eve's long flaxen locks.
          // Adam's curls have a darker and less coppery ground.
          const c = g.attributes.color
          const streak = Math.max(0, Math.sin(189 * turn + 0.49 * y)) ** 6
          const gain = k === 2 ? 0.96 + 0.49 * streak : 0.78 + 0.18 * streak
          c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain * 1.16, c.getZ(i) * gain * 0.9)
        }
      }
      g.setAttribute('art', dye)
    }
  }
  if (options.beard) {
    for (let j = -10; j <= 10; j++) {
      const x = j * 0.047
      m.curl(
        [
          [x, -0.47 - Math.max(0, 0.12 - Math.abs(x)), 0.658 - x * x * 0.81],
          [x, -0.688, 0.702 - x * x],
          [x * 0.78, -0.963, 0.592],
          [x * 0.52 + 0.03 * Math.sin(j), -1.26 + Math.abs(x) * 0.62, 0.524],
        ],
        [0.041, 0.073, 0.048, 0.004],
        tone(wig, 0.86 + 0.17 * Math.cos(j)),
        13,
        6
      )
    }
  }
  if (options.guard) {
    m.oval([0, 0.624, -0.11], [0.88, 0.714, 1], teal, [], 19)
    m.ring([0, 0.346, 0], 0.951, 0.093, gold, undefined, 23)
    m.rod([0, 0.37, 0.931], [0, -0.28, 0.889], 0.083, 0.042, teal)
    for (let i = -5; i <= 5; i++)
      m.oval(
        [Math.sin(i * 0.29) * 0.87, 0.573, Math.cos(i * 0.29) * 0.942 - 0.107],
        [0.041, 0.051, 0.047],
        gold,
        [],
        8
      )
  }
  assign(m, start, slot)
}

// Transfer the final socket and muzzle pigment onto the moving lids
// and lips after each sitter's custom skull and jaw corrections. Leave
// the wet edge and the lashes distinct from the skin.
export function settleRims(parts, { slot, inverse, h }) {
  const skull = parts.find((g) => g.userData.nativeHead && g.attributes.joints.getX(0) === slot)
  const { normal, color, position } = skull.attributes
  const local = position.clone().applyMatrix4(inverse)
  const sample = surfaceSampler(
    { attributes: { position: local }, index: skull.index },
    -0.72 * h,
    0.41 * h
  )
  const skin = new T.Vector3(),
    point = new T.Vector3(),
    tmp = new T.Vector3()
  const hit = {}
  const read = (attribute) =>
    skin
      .fromBufferAttribute(attribute, hit.a)
      .multiplyScalar(1 - hit.l - hit.k)
      .addScaledVector(tmp.fromBufferAttribute(attribute, hit.b), hit.l)
      .addScaledVector(tmp.fromBufferAttribute(attribute, hit.c), hit.k)
  for (const g of parts) {
    if (g.type !== 'PlaneGeometry' || g.name === 'Mouth lining') continue
    const { position: p, color: c, normal: n, joints } = g.attributes
    const role = joints?.getY(0) - slot
    if (role !== 4 && role !== 5 && role !== 7) continue
    for (let i = 0; i < p.count; i++) {
      const row = Math.floor(i / (g.parameters.widthSegments + 1)) / g.parameters.heightSegments
      if (row === 0) continue
      point.fromBufferAttribute(p, i).applyMatrix4(inverse)
      if (sample(point.x, point.y, null, hit) === null) continue
      const blend = role === 7 ? Math.sqrt(row) : Math.min(1, row * 2.2)
      point
        .fromBufferAttribute(c, i)
        .lerp(read(color), blend)
        .toArray(c.array, 3 * i)
      read(normal).normalize()
      point.fromBufferAttribute(n, i)
      if (point.dot(skin) < 0) point.negate()
      point
        .lerp(skin, blend)
        .normalize()
        .toArray(n.array, 3 * i)
    }
  }
}
