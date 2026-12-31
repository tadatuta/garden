import * as T from 'three'
import { Forms } from '../forms.js'
import { fitSpan, section, supporting } from '../world/cast.js'
import { hand } from '../world/people.js'
import { pulse } from '../world/rig.js'
import { sweep } from '../world/sculpt.js'
import { clamp } from '../paint.js'
import { focal, perch, sheet } from './register.js'
import { point } from './studio.js'

const bump = (x, y) => Math.exp(-x * x - y * y)

// Portrait abscissa in the bird study -> chest, waist and hip heights in
// that same study, turns of shoulders and pelvis, and breast relief.
// In particular, the two profiles on the drake face opposite ways.
const studies = new Map([
  [396, [138, 193, 224, 2.93, 2.56]],
  [322, [191, 239, 279, 0.05, 0.36, 0.19]],
  [589, [408, 445, 478, 0.5, 1.26, 0.15]],
  [635, [592, 637, 671, 1.79, 1.64]],
  [557, [803, 848, 893, -0.55, 0.87, 0.12]],
  [475, [797, 854, 910, 1.95, 2.07]],
  [901, [697, 731, 763, -0.82, -1.33]],
  [1181, [894, 941, 990, 0.87, 0.63]],
  [1303, [894, 941, 990, -0.84, -0.68]],
  [1233, [906, 949, 988, -2.17, -2.51]],
  [1459, [888, 938, 981, -0.34, -0.97, 0.22]],
  [1380, [874, 912, 958, 1.47, 2.13]],
  [418, [561, 593, 628, 1.33, 1.69]],
  [1715, [933, 982, 1019, -0.1, 0.09]],
  [1938, [1181, 1222, 1252, -0.76, -0.43]],
  [2003, [1184, 1227, 1256, -0.46, -0.28, 0.13]],
  [298, [1272, 1344, 1404, -1.37, -1.02]],
  [802, [1405, 1469, 1536, -0.42, -0.99, 0.18]],
  [727, [1438, 1483, 1535, 0.91, 0.56]],
  [2072, [337, 379, 420, 0.35, 1.06]],
])

// Divide the existing loft strips along their length. This keeps
// the original silhouettes even at sharp bends such as the seated hip.
export function refineTorso(g) {
  const { widthSegments: sides, heightSegments: rows } = g.parameters
  const { uv } = g.attributes
  const stride = sides + 1
  const stations = [0]
  for (let j = 0; j < rows; j++) {
    const span = (uv.getY(j * stride) - uv.getY((j + 1) * stride)) * sheet[1]
    const count = Math.ceil(span / 7)
    for (let k = 1; k <= count; k++) stations.push(j + k / count)
  }
  const dense = new T.PlaneGeometry(1, 1, sides, stations.length - 1)
  const knots = Array.from({ length: rows + 1 }, (_, j) => j)
  for (const key of ['position', 'uv', 'dye']) {
    const { array, itemSize } = g.attributes[key]
    const width = stride * itemSize
    const curve = new T.LinearInterpolant(knots, array, width)
    const data = new Float32Array(stations.length * width)
    stations.forEach((t, j) => data.set(curve.evaluate(t), j * width))
    dense.setAttribute(key, new T.BufferAttribute(data, itemSize))
  }
  dense.setAttribute('brush', new T.BufferAttribute(new Float32Array(stations.length * stride * 4), 4))
  return dense
}

export function modelTorso(g, id, study = studies.get(id)) {
  if (!study) {
    g.computeVertexNormals()
    return
  }
  const [chest, waist, hip, shoulders, pelvis, breast = 0, submerged = false] = study
  // The profile on the drake, the bowed listener and the two bathers
  // hold one shoulder higher than the other in the painting.
  const form = supporting(breast > 0)
  const shoulderLift = { 475: 0.18, 901: -0.19, 1233: 0.23, 1380: -0.21 }[id] ?? 0
  const { position: p, dye, uv, normal } = g.attributes
  const sides = g.parameters.widthSegments
  const q = new T.Vector3(),
    seam = new T.Vector3()
  // A cross-section has its own width and depth. On a sitter in
  // profile the breast and the gluteal plane change the silhouette.
  const across = new T.Vector3(),
    out = new T.Vector3(),
    depth = new T.Vector3()
  const riding = id === 475 || id === 557 || id === 901
  for (let row = 0; row < p.count; row += sides + 1) {
    const y = (1 - uv.getY(row)) * sheet[1]
    const turn = T.MathUtils.lerp(shoulders, pelvis, T.MathUtils.smoothstep(y, chest, hip))
    const t = (y - chest) / (waist - chest),
      h = (y - waist) / (hip - waist)
    across.fromBufferAttribute(p, row + sides / 2).sub(q.fromBufferAttribute(p, row))
    depth.fromBufferAttribute(p, row + sides / 4).sub(q.fromBufferAttribute(p, row + (3 * sides) / 4))
    const radius = 0.5 * Math.sqrt(across.length() * depth.length())
    across.normalize()
    depth.addScaledVector(across, -across.dot(depth)).normalize()
    const sin = Math.sin(turn),
      cos = Math.cos(turn)
    const lift = shoulderLift * (1 - T.MathUtils.smoothstep(t, 0.05, 0.97))
    const support =
      id === 901
        ? 1 - T.MathUtils.smoothstep(t, 0.27, 0.72)
        : riding
          ? 1 - T.MathUtils.smoothstep(h, 0.47, 0.91)
          : 1
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides
      const near = Math.sin(a),
        facing = Math.sin(a - turn)
      const side = -Math.cos(a - turn),
        u = Math.abs(side)
      const k = row + i
      // Wind the sternum and the sacrum with the sitter, independently
      // of which side of the figure the painter could see.
      // The outer clavicle, acromion and axillary fold lift together.
      // Stop the added relief at the three fitted rider silhouettes.
      const shoulderLevel = t + lift * side
      const collar = bump((u - 0.42) / 0.42, (shoulderLevel + 0.54 + 0.19 * u) / 0.13)
      const sternum = bump(u / 0.14, (t + 0.13) / 0.46)
      const rib = bump((u - 0.51) / 0.39, (t - 0.3 - 0.27 * u) / 0.23)
      const breastLine = t + (0.6 * lift - 0.046) * side + 0.61 * (u - 0.46) ** 2
      const chestArc = bump((u - 0.44) / 0.335, breastLine / (breastLine < 0 ? 0.39 : 0.27))
      const fold = bump((u - 0.46) / 0.33, (breastLine - 0.275) / 0.122)
      const apex = bump((u - 0.49) / 0.105, (breastLine - 0.061) / 0.103)
      const armpit = bump((u - 0.865) / 0.15, (shoulderLevel + 0.13) / 0.28)
      const belly = bump(u / 0.72, (h - 0.46) / 0.57)
      const navel = bump(u / 0.112, (h - 0.22) / 0.105)
      const bladeLine = shoulderLevel + 0.24 - 0.39 * u
      const blades = bump((u - 0.47) / 0.39, bladeLine / 0.53)
      const bladeEdge = bump((u - 0.38) / 0.22, (bladeLine - 0.42) / 0.19)
      const spine = bump(u / (0.14 + 0.038 * clamp(h)), (t - 0.18) / 1.06)
      const loins = bump((u - 0.26 - 0.12 * clamp(h)) / 0.23, (h - 0.24) / 0.54)
      const sacrum = bump(u / 0.28, (h - 0.7 + 0.28 * u) / 0.32)
      const weight = riding ? 0.11 : 0.064 * side * Math.sin(pelvis - shoulders)
      const seat = bump((u - 0.421) / 0.39, (h - 1.056 + weight) / (riding ? 0.416 : 0.52))
      const crease = bump((u - 0.36) / 0.32, (h - 1.402 + weight + 0.47 * (u - 0.39) ** 2) / 0.127)
      const dimple = bump((u - 0.26) / 0.119, (h - 0.679) / 0.131)
      // Carry the tilted pelvic rim into both thigh roots. The groin
      // folds end on either side of the rounded pubic arch.
      const pelvicLevel = h + weight
      const groin = bump((pelvicLevel - 1.08 + 0.61 * u) / 0.122, (u - 0.44) / 0.286)
      const arch = bump(u / 0.299, (pelvicLevel - 0.994) / 0.304)
      const cleft = bump(u / 0.139, (pelvicLevel - 1.17) / 0.44)
      const flank = bump((u - 0.86) / 0.33, h / 0.48)
      const iliac = bump((u - 0.76) / 0.32, (h - 0.57 + 0.24 * u) / 0.24)
      const front =
        0.064 * collar -
        0.052 * sternum +
        (0.07 + breast) * chestArc -
        breast * (0.29 * fold - 0.11 * apex) -
        0.043 * armpit +
        0.055 * rib +
        0.124 * belly -
        0.069 * navel +
        0.043 * arch -
        0.041 * groin
      const back =
        0.14 * blades -
        0.043 * bladeEdge -
        0.081 * spine +
        0.051 * loins +
        0.035 * sacrum +
        0.213 * seat -
        0.167 * cleft -
        0.036 * dimple -
        0.061 * crease
      // The swimmers gathered around the dark fruit show only their
      // shoulders. The upper arm emerges from the deltoid and falls
      // against the rib cage into the water, all in a single silhouette.
      const shoulder = submerged ? 1 : riding ? 0 : 0.43
      const cap = shoulder * bump((u - 0.981) / 0.116, (shoulderLevel + 0.166) / 0.475)
      const inner = shoulder * bump((u - 0.8) / 0.105, (shoulderLevel - 0.227) / 0.46)
      const relief = (facing > 0 ? front : back) * Math.abs(facing) + 0.062 * iliac - 0.083 * flank
      // Resolve the sagittal and transverse offsets separately. The
      // lower edge of a seated figure stays fitted to the moving wing.
      const profile =
        section(form, 4, (hip - y) / (hip - chest + 0.68 * (waist - chest)), a - turn - Math.PI / 2) - 1
      const sagittal = facing * (relief + profile)
      const transverse = side * (profile + 0.31 * relief + 0.024 * iliac + 0.121 * cap - 0.075 * inner)
      out
        .copy(across)
        .multiplyScalar(sin * sagittal + cos * transverse)
        .addScaledVector(depth, cos * sagittal - sin * transverse)
      q.fromBufferAttribute(p, k).addScaledVector(out, radius * support)
      p.setXYZ(k, q.x, q.y, q.z)

      // Chalk on the upper planes, warm earth in the narrow folds and
      // a thin green reflection on the side turned towards the water.
      const light =
        facing > 0
          ? collar + 0.6 * chestArc + 0.45 * belly
          : 0.83 * blades + 0.47 * loins + 0.29 * sacrum + 0.48 * seat
      const shade =
        facing > 0
          ? 0.077 * sternum +
            (0.049 + breast * 0.51) * fold +
            0.24 * navel +
            0.092 * groin +
            0.083 * armpit
          : 0.108 * spine + 0.063 * bladeEdge + 0.207 * cleft + 0.086 * crease + 0.063 * dimple
      const earth = shade * Math.abs(facing) + 0.078 * flank + 0.145 * inner
      const chalk = 0.072 * light * Math.abs(facing) + 0.037 * iliac + 0.073 * cap
      const reflected = 0.043 * bump((h - 1.31) / 0.49, (side + 0.52) / 0.79)
      const lake = breast * apex * Math.max(0, facing)
      dye.setXYZW(
        k,
        dye.getX(k) * (1 + chalk - 0.8 * earth - reflected),
        dye.getY(k) * (1 + chalk - 1.13 * earth - 0.79 * lake),
        dye.getZ(k) * (1 + 0.89 * chalk - 1.31 * earth + reflected - 0.93 * lake),
        dye.getW(k) * T.MathUtils.smoothstep(near, -0.1, 0.79)
      )
    }
  }
  g.computeVertexNormals()
  // The duplicate loft seam must shade as a single edge after sculpting.
  for (let row = 0; row < p.count; row += sides + 1) {
    seam
      .fromBufferAttribute(normal, row)
      .add(q.fromBufferAttribute(normal, row + sides))
      .normalize()
    normal.setXYZ(row, seam.x, seam.y, seam.z)
    normal.setXYZ(row + sides, seam.x, seam.y, seam.z)
  }
}

// The bend in the chain defines the outer point of a knee or elbow.
// Carry the recessed fold on the opposite side and turn the calf or
// forearm towards it. Work in the joint plane, independent of the viewer.
function jointPlanes(g, rows, sides, peak, end, leg, phase) {
  const { position, dye } = g.attributes
  const direction = new T.Vector3(),
    centre = new T.Vector3(),
    radial = new T.Vector3()
  const axis = new T.Vector3(),
    along = new T.Vector3()
  const joint = new T.Vector3().fromArray(rows[peak])
  direction
    .subVectors(joint, centre.fromArray(rows[0]))
    .normalize()
    .add(along.subVectors(joint, centre.fromArray(rows[end])).normalize())
  const bend = Math.min(direction.length() * 0.78, 1)
  direction.normalize()
  for (let j = 1; j < end; j++) {
    centre.fromArray(rows[j])
    along
      .fromArray(rows[j + 1])
      .sub(axis.fromArray(rows[j - 1]))
      .normalize()
    axis.copy(direction).addScaledVector(along, -direction.dot(along)).normalize()
    const t = phase[j]
    for (let i = j * sides; i < (j + 1) * sides; i++) {
      radial.fromBufferAttribute(position, i).sub(centre)
      const facing = axis.dot(radial) / Math.max(radial.length(), 0.000001)
      const fold = bend * bump((facing + 0.98) / 0.38, t / 0.115)
      const tip = bend * bump((facing - 0.98) / 0.44, t / (leg ? 0.165 : 0.132))
      const hollow = bump((facing + 0.42) / 0.45, (t + 0.25) / 0.185)
      const ridge = bump((facing - 0.94) / 0.27, (t - 0.4) / 0.29)
      const tendon = bump((facing + 0.84) / 0.37, (t - 0.66) / 0.19)
      const outer = bump((facing - 0.1) / 0.61, (t + 0.74) / 0.19)
      // Carve within the original outline. In particular the soles
      // touching the wing and wrists touching a shoulder stay fixed.
      const taper = 1 - T.MathUtils.smoothstep(Math.abs(t), 0.57, 0.93)
      const relief =
        taper *
        (0.091 * fold + 0.042 * hollow + 0.046 * tendon + 0.035 * (1 - tip) * Math.exp(-38 * t * t))
      radial.multiplyScalar(1 - relief).add(centre)
      position.setXYZ(i, radial.x, radial.y, radial.z)
      const chalk = 0.071 * tip + 0.043 * ridge + 0.051 * outer
      const shade = 0.183 * fold + 0.078 * hollow + 0.061 * tendon
      const flush = 0.047 * Math.exp(-41 * t * t)
      dye.setXYZ(
        i,
        dye.getX(i) * (1 + chalk - 0.66 * shade + flush),
        dye.getY(i) * (1 + chalk - shade - 0.57 * flush),
        dye.getZ(i) * (1 + 0.81 * chalk - 1.12 * shade - flush)
      )
    }
  }
  g.computeVertexNormals()
}

// The same painted wash is used on the grouped and articulated figures.
// Stop foliage and feathers bleeding through the far side of the skin.
export function skinWash(g) {
  const { position, normal, dye, brush } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i) - perch.y,
      z = position.getZ(i) - perch.z
    const cosine = -(x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i)) / Math.hypot(x, y, z)
    dye.setW(i, dye.getW(i) * T.MathUtils.smoothstep(cosine, -0.21, 0.63))
    brush.setXYZW(i, (x + 0.58 * z) * 2.9, (y - 0.67 * z) * 2.9, 5, 1)
  }
}

export function groupedTorso(studio, x, study) {
  const g = refineTorso(studio.shapes.pop())
  modelTorso(g, x, study)
  skinWash(g)
  studio.shapes.push(g)
}

// Interpolate the painted shoulder, elbow and wrist (or hip, knee and
// ankle) in space. Elliptical sections turn with the limb through a bend.
export function limb(s, points, d, tone, n) {
  if (points.length < 3) {
    s.hose(
      points.map(([x, y, , z = 0]) => [x, y, d + z]),
      points.map((q) => q[2]),
      tone,
      n
    )
    return
  }
  const centres = points.map(([x, y, , z = 0]) => point(x, y, d + z))
  const path = new T.CatmullRomCurve3(centres)
  const radii = points.map(([, , r, z = 0]) => (r * (d + z)) / focal)
  const rows = []
  // The optional fifth field marks a joint in the drawing. Several legs
  // continue past the ankle and some forearms include a foreshortened hand.
  // Measure muscle positions along each bone independently of those details.
  const steps = 5
  const count = (points.length - 1) * steps
  const hinge = points.findIndex((p) => p[4] === 'knee' || p[4] === 'elbow')
  const distal = points.findIndex((p) => p[4] === 'ankle' || p[4] === 'wrist')
  const peak = (hinge < 0 ? Math.floor((points.length - 1) / 2) : hinge) * steps
  const end = distal < 0 ? count : distal * steps
  const leg = points[hinge]?.[4] === 'knee'
  const sculpt = n > 6 && points[0][2] >= 9
  const phase = []
  const samples = path.getPoints(count)
  const lengths = [0]
  for (let i = 1; i <= count; i++) lengths.push(lengths[i - 1] + samples[i].distanceTo(samples[i - 1]))
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      k = t * (points.length - 1),
      j = Math.min(points.length - 2, Math.floor(k)),
      f = k - j
    const r = T.MathUtils.lerp(radii[j], radii[j + 1], f * f * (3 - 2 * f))
    const span = i < peak ? lengths[peak] : lengths[end] - lengths[peak]
    phase[i] = (lengths[i] - lengths[peak]) / Math.max(span, 1e-6)
    const u = sculpt ? 0.5 + 0.5 * phase[i] : t
    const muscle = 0.102 * bump((u - 0.194) / 0.107, 0) + 0.112 * bump((u - 0.642) / 0.086, 0)
    const joint = 0.091 * bump((u - 0.47) / 0.087, 0)
    rows.push([...samples[i].toArray(), r * (1 + muscle), r * (0.872 + joint + 1.54 * muscle)])
  }
  const g = sweep(new Forms(), rows, 0xffffff, Math.max(12, n), [0.03, 0.01, 1])
  g.deleteAttribute('color')
  g.deleteAttribute('wind')
  s.apply(g, tone)
  if (sculpt) {
    const sides = Math.max(12, n)
    fitSpan(g, supporting(), leg ? 2 : 0, sides, 0, peak)
    fitSpan(g, supporting(), leg ? 3 : 1, sides, peak, end)
    jointPlanes(g, rows, sides, peak, end, leg, phase)
  }
}

// Reuse the articulated figure's four fingers, thumb and nail beds.
// Match palm width and reach independently, preserving each hand contact.
export function palm(s, x, y, tx, ty, d, scale, open, skin) {
  const f = new Forms(),
    side = tx < x ? -1 : 1
  f.world = s.world
  f.form = supporting()
  hand(f, [-1, 1, 0], [0, 1, 0], side, skin, open < 0.7, clamp(0.83 + open * 1.88, 1, 6))
  const mesh = f.mesh(s.world.covePaint)
  const px = d / focal
  const length = ((Math.hypot(tx - x, ty - y) + 13 * scale) * px) / 0.17
  const width = scale * px * 205
  const g = mesh.geometry
  const { position, normal } = g.attributes
  position.setUsage(T.DynamicDrawUsage)
  const roll = side * (1.2 - 0.084 * open)
  const angle = Math.atan2(y - ty, tx - x)
  const freeTips = []
  // These two hands are silhouetted clear of the shell above the wrists.
  if (s.name === 'Синяя скорлупа')
    for (let i = 0; i < position.count; i++) {
      const tip = (position.getX(i) - 0.094) / 0.08
      if (tip > 0) freeTips.push({ i, tip })
    }
  // Point the palm into the painted plane and rotate about the wrist.
  g.translate(0, -1, 0).scale(length, width, width).rotateX(roll).rotateZ(angle).rotateX(perch.pitch)
  if (freeTips.length) {
    const xAxis = new T.Vector3(1, 0, 0),
      zAxis = new T.Vector3(0, 0, 1)
    const turned = (v) =>
      v.applyAxisAngle(xAxis, roll).applyAxisAngle(zAxis, angle).applyAxisAngle(xAxis, perch.pitch)
    const along = turned(xAxis.clone())
    const inward = turned(zAxis.clone().multiplyScalar(0.008 * width))
    for (const tip of freeTips) {
      tip.position = new T.Vector3().fromBufferAttribute(position, tip.i)
      tip.normal = new T.Vector3().fromBufferAttribute(normal, tip.i)
      // Transform normals by the inverse transpose of the fingertip shear.
      tip.slope = (tip.normal.dot(inward) * 2 * tip.tip) / (0.08 * length)
    }
    const next = new T.Vector3()
    const period = side < 0 ? 5.7 : 6.6
    let last = 0
    g.computeBoundingSphere()
    const reach = Math.max(...freeTips.map(({ tip }) => tip * tip))
    g.boundingSphere.radius += inward.length() * reach
    s.world.animate.push((t) => {
      const phase = (t + (side < 0 ? 0 : 0.64)) % period
      const flex = pulse(phase, 1.08, 1.58, 1.79, 2.58)
      if (flex === last) return
      last = flex
      for (const { i, tip, position: rest, normal: n, slope } of freeTips) {
        next.copy(rest).addScaledVector(inward, flex * tip * tip)
        position.setXYZ(i, next.x, next.y, next.z)
        next
          .copy(n)
          .addScaledVector(along, -flex * slope)
          .normalize()
        normal.setXYZ(i, next.x, next.y, next.z)
      }
      position.needsUpdate = normal.needsUpdate = true
    })
  }
  // Keep the nail beds and finger pads painted by hand(), then give
  // them the same skin medium as the wrist. Fingers move in local space.
  const dye = new T.BufferAttribute(new Float32Array(position.count * 4), 4)
  const brush = new T.BufferAttribute(new Float32Array(position.count * 4), 4)
  const { color } = g.attributes
  for (let i = 0; i < position.count; i++) {
    dye.setXYZW(i, color.getX(i), color.getY(i), color.getZ(i), 0)
    const z = position.getZ(i)
    brush.setXYZW(i, 2.9 * (position.getX(i) + 0.58 * z), 2.9 * (position.getY(i) - 0.67 * z), 5, 1)
  }
  g.setAttribute('dye', dye)
  g.setAttribute('brush', brush)
  mesh.position.copy(point(x, y, d))
  mesh.name = s.name + ' · кисть'
  return mesh
}
