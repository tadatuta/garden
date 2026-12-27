import * as T from 'three'
import { Model, ivory } from '../art.js'
import { sweep, surfaceSampler } from '../sculpt.js'
import { ribbon } from '../eyes.js'
import { pulse } from '../rig.js'
import { clamp, color } from '../../paint.js'

// Only the old opaque neck, stopper and rim reach past x=5 on this fruit.
function openNeck(g) {
  const p = g.attributes.position,
    a = g.index.array,
    keep = []
  for (let i = 0; i < a.length; i += 3) {
    if (Math.max(p.getX(a[i]), p.getX(a[i + 1]), p.getX(a[i + 2])) < 5)
      keep.push(a[i], a[i + 1], a[i + 2])
  }
  g.setIndex(keep)
}

function watcher(m) {
  const falloff = (x, y, cx, cy, width, height) =>
    Math.exp(-(((x - cx) / width) ** 2 + ((y - cy) / height) ** 2))
  const orbit = (x, y) => falloff(Math.abs(x), y, 0.143, 0.037, 0.09, 0.062)
  const cheek = (x, y) => falloff(Math.abs(x), y, 0.182, -0.092, 0.102, 0.103)
  const dye = (x, y, z) => {
    const light = clamp(0.41 + 0.96 * z + 0.29 * y - 0.26 * x)
    return color(0x80624e)
      .lerp(color(0xe0ccab), light)
      .lerp(color(0x765744), 0.3 * orbit(x, y) * clamp(3 * z))
      .lerp(color(0xb1846e), 0.26 * cheek(x, y) * clamp(3 * z))
  }
  m.oval([0, 0.07, -0.08], [0.397, 0.526, 0.372], 0x382a25, [], 20)
  const face = m.oval([0, -0.03, 0.065], [0.345, 0.49, 0.325], dye, [], 54)
  const p = face.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      front = clamp((z - 0.11) / 0.18)
    const relief =
      0.037 * cheek(x, y) -
      0.034 * orbit(x, y) +
      0.03 * falloff(Math.abs(x), y, 0.14, 0.115, 0.13, 0.054) +
      0.049 * falloff(x, y, 0, -0.005, 0.037, 0.122) +
      0.052 * falloff(x, y, 0.007, -0.071, 0.048, 0.04) +
      0.038 * falloff(Math.abs(x), y, 0.043, -0.103, 0.029, 0.026) +
      0.03 * falloff(x, y, 0, -0.208, 0.117, 0.056) +
      0.027 * falloff(x, y, 0, -0.326, 0.143, 0.077)
    p.setZ(i, z + front * relief)
  }
  face.computeVertexNormals()
  m.wash(face, [587, 756, 10, 16], 0.31)
  const surface = surfaceSampler(face, -0.28, 0.17)
  const onFace = (x, y, offset = 0.002) => [x, y, surface(x, y, 0.35) + offset]
  const segments = m.world.cpu ? 10 : 18
  const features = []
  const sclera = color(0xc9b89d),
    iris = color(0x46372b),
    tint = sclera.clone()
  const paintEye = (x, y, cx, cy) =>
    tint.copy(sclera).lerp(iris, clamp((0.023 - Math.hypot(x - cx, y - cy)) * 125))
  for (const side of [-1, 1]) {
    const center = 0.141 * side,
      level = side > 0 ? 0.035 : 0.029
    const eye = (t, h) => {
      const x = center + 0.075 * t,
        dome = Math.max(0, 1 - t * t),
        y = level + side * t * 0.009 + h * dome * (h > 0 ? 0.022 : 0.014)
      return onFace(x, y, 0.002 + 0.009 * dome * (1 - 0.5 * h * h))
    }
    const white = ribbon(
      m,
      segments,
      4,
      (t, v) => eye(t, 1 - 2 * v),
      (x, y) => paintEye(x, y, center + 0.01, level + 0.005)
    )
    const rim = Array.from({ length: segments + 1 }, (_, i) => eye((2 * i) / segments - 1, 1))
    const lid = m.curl(rim, [0.001, 0.007, 0.006, 0.002], 0x795b47, segments, 5)
    const brow = m.curl(
      [onFace(0.06 * side, 0.117), onFace(0.142 * side, 0.135), onFace(0.221 * side, 0.11)],
      [0.004, 0.012, 0.002],
      0x755945,
      12,
      5
    )
    features.push(
      { geometry: white, kind: 'eye', center, level, side },
      { geometry: lid, kind: 'lid', center, level, side },
      { geometry: brow, kind: 'brow' }
    )
    m.curl(
      [onFace(0.027 * side, -0.113), onFace(0.049 * side, -0.111), onFace(0.063 * side, -0.101)],
      [0.001, 0.006, 0.001],
      0x795543,
      8,
      5
    )
  }
  const mouth = m.curl(
    [
      onFace(-0.087, -0.21),
      onFace(-0.04, -0.199),
      onFace(0.006, -0.207),
      onFace(0.043, -0.2),
      onFace(0.084, -0.208),
    ],
    [0.001, 0.005, 0.006, 0.005, 0.001],
    0x825e50,
    16,
    5
  )
  features.push({ geometry: mouth, kind: 'mouth' })

  // Model merges the feature ranges in shape order into the existing head.
  let offset = 0
  for (const shape of m.shapes) {
    const count = shape.attributes.position.count
    const feature = features.find(({ geometry }) => geometry === shape)
    if (feature) {
      feature.start = offset
      feature.end = offset + count
      delete feature.geometry
    }
    offset += count
  }
  const head = m.place()
  head.name = 'Лицо смотрит на мышь'
  head.position.set(2.94, 1.13, 0.164)
  head.rotation.set(0, 1.02, 0, 'YXZ')
  const position = head.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const pigment = head.geometry.attributes.color.setUsage(T.DynamicDrawUsage)
  const first = features[0].start * 3
  const rest = position.array.slice(first)
  let animated = false
  function express(lookX, lookY, blink, lift, tension) {
    const active = !!(lookX || lookY || blink || lift || tension)
    if (!active && !animated) return
    animated = active
    for (const { kind, start, end, side, center, level } of features)
      for (let i = start * 3; i < end * 3; i += 3) {
        const x = rest[i - first],
          y = rest[i - first + 1]
        if (kind === 'brow')
          position.array[i + 1] = y + lift * (0.006 + 0.009 * clamp(1 - Math.abs(x) / 0.24))
        else if (kind === 'mouth')
          position.array[i + 1] = y - 0.008 * tension * clamp(Math.abs(x) / 0.087)
        else {
          const seam = level + (side * (x - center) * 0.009) / 0.075 - 0.003
          position.array[i + 1] = T.MathUtils.lerp(y, seam, 0.98 * blink)
          if (kind === 'eye')
            paintEye(x, y, center + 0.01 + lookX, level + 0.005 + lookY).toArray(pigment.array, i)
        }
      }
    for (const attribute of [position, pigment]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(first, rest.length)
      attribute.needsUpdate = true
    }
  }
  return { head, express }
}

function grip(m) {
  const skin = 0xd3b592
  for (let i = 0; i < 4; i++) {
    const z = 0.25 + i * 0.072,
      y = 1.18 - Math.sqrt(0.78 ** 2 - z * z)
    m.curl(
      [
        [2.63, y + 0.042, z],
        [2.9, y + 0.075, z],
        [3.01 - 0.015 * i, y + 0.018, z],
      ],
      [0.047, 0.042, 0.026],
      skin,
      9
    )
  }
}

export default function (w) {
  const fruit = w.scene.getObjectByName('Стеклянный шар на плоде')
  if (!fruit || !w.film) return
  openNeck(fruit.geometry)
  const lip = 5.57,
    axisY = 1.18,
    mouthRadius = 0.793,
    rootRadius = 0.83,
    length = 3.06
  const bore = new T.CylinderGeometry(mouthRadius, rootRadius, length, w.cpu ? 28 : 40, 1, true)
  bore.rotateZ(-Math.PI / 2).translate(lip - length / 2, axisY, 0)
  const tube = new T.Mesh(bore, w.film)
  tube.name = 'Прозрачное горлышко плода'
  fruit.add(tube)
  const m = new Model(w, 563, 773, 'Лицо и мышь в горлышке плода')
  m.oval([2.54, 1.18, 0], [0.293, 0.849, 0.85], 0x382521, [], 26)
  m.ring([2.62, 1.18, 0], 0.836, 0.065, 0xd59b64, [0, Math.PI / 2, 0])
  m.ring(
    [lip, axisY, 0],
    mouthRadius,
    0.018,
    (x, y, z) => {
      const lowerArc = clamp((axisY + 0.49 - y) * 1.4),
        litEdge = clamp((x - lip) * 44 + 0.48)
      return color(0x303c36).lerp(color(0xbbc4af), lowerArc * (0.38 + 0.5 * litEdge) + 0.1 * Math.abs(z))
    },
    [0, Math.PI / 2, 0]
  )
  // Two close streaks cross the face, between finer glints at the shoulders.
  // Follow the taper of the glass, including where the strokes meet the lip.
  for (const [a, start, end, width, tint] of [
    [1.44, 2.64, 5.45, 0.009, 0xc3c9b8],
    [0.57, 2.67, lip, 0.017, 0xe0dcc2],
    [0.41, 2.64, lip, 0.01, 0xb4c2b9],
    [-1.38, 2.69, 5.49, 0.008, 0xa6b2a5],
  ]) {
    const at = (t, bend) => {
      const x = T.MathUtils.lerp(start, end, t),
        r = mouthRadius + ((rootRadius - mouthRadius) * (lip - x)) / length
      return [x, axisY + Math.sin(a + bend) * r, Math.cos(a + bend) * r]
    }
    m.curl(
      [at(0, 0.021), at(0.27, 0), at(0.72, -0.013), at(1, 0.006)],
      [width * 0.35, width, width * 0.68, width * 0.28],
      tint,
      10,
      5
    )
  }
  grip(m)
  // Paws straddle the wet inner wall. The tail falls outside the lip.
  const coat = (x, y) =>
    color(0x352b24).lerp(color(0xb5a180), clamp(0.1 + y * 0.62 + 0.08 * Math.sin(42 * x)))
  const back = sweep(
    m,
    [
      [4.73, 0.734, 0.38, 0.097, 0.117],
      [4.9, 0.73, 0.38, 0.218, 0.182],
      [5.13, 0.797, 0.38, 0.29, 0.235],
      [5.31, 0.82, 0.38, 0.292, 0.24],
      [5.49, 0.807, 0.38, 0.218, 0.178],
      [5.58, 0.76, 0.38, 0.054, 0.063],
    ],
    coat,
    22
  )
  m.wash(back, [619, 765, 11, 8], 0.25)
  for (const s of [-1, 1]) {
    const z = 0.38 + s * 0.134,
      y = 1.18 - Math.sqrt(0.79 ** 2 - z * z)
    for (const x of [4.84, 5.29]) {
      m.oval([x, y + 0.12, z], [0.077, 0.133, 0.061], coat, [0, 0, -0.32], 10)
      m.oval([x - 0.064, y + 0.023, z], [0.097, 0.03, 0.044], 0x594136, [0.47, 0, 0], 10)
    }
  }
  m.curl(
    [
      [5.46, 0.808, 0.38],
      [5.76, 0.698, 0.384],
      [6.14, 0.174, 0.389],
      [6.45, 0.01, 0.56],
      [6.68, 0.016, 0.631],
    ],
    [0.044, 0.035, 0.021, 0.014, 0.004],
    0x352c27,
    30
  )
  const body = m.place()
  const fur = (x, y) => coat(x, y + 0.734)
  const muzzle = sweep(
    m,
    [
      [0.07, 0, 0, 0.115],
      [-0.081, 0.01, 0, 0.197],
      [-0.22, -0.016, 0, 0.152],
      [-0.41, -0.095, 0, 0.058],
      [-0.465, -0.096, 0, 0.022],
    ],
    fur,
    18
  )
  m.wash(muzzle, [614, 768, 5, 5], 0.25)
  m.oval([-0.464, -0.096, 0], [0.038, 0.028, 0.034], 0x241b1a, [], 10)
  for (const s of [-1, 1]) {
    m.oval([-0.137, 0.168, 0.132 * s], [0.076, 0.126, 0.049], fur, [s * 0.3, 0, 0.31], 14)
    m.oval([-0.149, 0.18, 0.162 * s], [0.052, 0.082, 0.032], 0x774c43, [s * 0.3, 0, 0.31], 10)
    m.oval([-0.245, 0.033, 0.135 * s], [0.038, 0.039, 0.029], 0x100e0c, [], 12)
    m.oval([-0.264, 0.047, 0.156 * s], [0.009, 0.009, 0.008], ivory, [], 7)
    for (let j = -1; j <= 1; j++)
      m.curl(
        [
          [-0.392, -0.083, 0.045 * s],
          [-0.425, -0.082 + 0.021 * j, 0.163 * s],
          [-0.49 + 0.05 * j, -0.105 + 0.064 * j, 0.291 * s],
        ],
        [0.005, 0.003, 0.001],
        0x8f8871,
        7,
        4
      )
  }
  const head = m.place()
  head.name = 'Мышь принюхивается'
  body.add(head)
  head.position.set(4.823, 0.735, 0.38)
  head.userData.foley = { profile: ['brush', 7.6, 0.076, 13, 1.64, 'silk'], point: [-0.37, -0.08, 0] }
  const { head: face, express } = watcher(m)
  body.add(face)
  const muzzlePoint = new T.Vector3()
  const inverseFace = new T.Matrix4()
  w.animate.push((t) => {
    const sniff = (0.5 + 0.5 * Math.cos(1.47 * t)) ** 5
    head.rotation.z = 0.052 * Math.sin(2.49 * t) + sniff * (0.073 * Math.sin(19 * t) - 0.12)
    head.rotation.y = 0.105 * Math.sin(1.31 * t) + sniff * 0.11
    const phase = t % ((2 * Math.PI) / 1.47)
    const gaze = pulse(phase, 0.12, 0.4, 0.88, 1.69)
    const attention = pulse(phase, 0.31, 0.84, 1.19, 2.08)
    // The eyes reach the moving muzzle first. A blink releases the stare.
    face.rotation.set(0.044 * attention, 1.02 + 0.091 * attention, 0.024 * Math.sin(0.83 * t))
    head.updateMatrix()
    face.updateMatrix()
    muzzlePoint
      .set(-0.464, -0.096, 0)
      .applyMatrix4(head.matrix)
      .applyMatrix4(inverseFace.copy(face.matrix).invert())
    const depth = Math.max(0.01, muzzlePoint.z)
    express(
      0.041 * clamp(muzzlePoint.x / depth, -0.5, 0.5) * gaze,
      0.028 * clamp((muzzlePoint.y - 0.03) / depth, -0.48, 0.48) * gaze,
      pulse(phase, 1.53, 1.63, 1.66, 1.85),
      attention,
      pulse(phase, 0.52, 1.02, 1.29, 1.99)
    )
  })
}
