import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import * as T from 'three'
import { Model } from '../art.js'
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
  nativeHead(face, supporting(), [0, -0.03, 0.065])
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

const sniffPeriod = (2 * Math.PI) / 1.47

function mouse(m, mount, floor) {
  const cpu = m.world.cpu,
    ash = color(0x55584f),
    slate = color(0x3d423d),
    charcoal = color(0x1e211d),
    tint = ash.clone()
  const coat = (x, y, z) =>
    tint
      .copy(slate)
      .lerp(charcoal, 0.87 * T.MathUtils.smoothstep(x, 4.85, 5.32))
      .lerp(ash, 0.26 * clamp((y - 0.76) * 3.4) + 0.048 * (1 + Math.sin(69 * x + 27 * z)))
  const attach = (parent, name, at = [0, 0, 0]) => {
    const part = m.place()
    part.name = name
    part.position.set(...at)
    parent.add(part)
    return part
  }
  const back = sweep(
    m,
    [
      [4.76, 0.757, 0.36, 0.085, 0.09],
      [4.87, 0.765, 0.36, 0.179, 0.153],
      [4.99, 0.794, 0.359, 0.219, 0.177],
      [5.1, 0.819, 0.359, 0.261, 0.205],
      [5.21, 0.838, 0.358, 0.276, 0.218],
      [5.32, 0.828, 0.358, 0.255, 0.208],
      [5.43, 0.81, 0.358, 0.209, 0.176],
      [5.53, 0.788, 0.36, 0.126, 0.117],
      [5.58, 0.777, 0.36, 0.035, 0.039],
    ],
    coat,
    cpu ? 12 : 24
  )
  m.wash(back, [620.2, 764.45, 12, 10.65], 0.16)
  const torso = attach(mount, 'Спина мыши')
  const ribs = torso.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = ribs.array.slice()
  const lift = new Float32Array(ribs.count)
  for (let i = 0; i < ribs.count; i++)
    lift[i] = clamp((5.38 - ribs.getX(i)) / 0.4) * clamp((ribs.getY(i) - 0.59) / 0.36)

  for (const [hind, side, x, z] of [
    [false, -1, 4.78, 0.246],
    [false, 1, 4.84, 0.483],
    [true, -1, 5.31, 0.236],
    [true, 1, 5.38, 0.462],
  ]) {
    const y = floor(x, z)
    const limb = hind
      ? [
          [5.32, 0.782, 0.36 + 0.13 * side, 0.109, 0.079],
          [5.3, y + 0.157, z + 0.034 * side, 0.08, 0.058],
          [x + 0.057, y + 0.07, z, 0.053, 0.039],
          [x + 0.021, y + 0.032, z, 0.026, 0.027],
        ]
      : [
          [4.94, 0.724, 0.36 + 0.112 * side, 0.076, 0.067],
          [x + 0.077, y + 0.181, z + 0.017 * side, 0.067, 0.044],
          [x + 0.08, y + 0.092, z, 0.044, 0.032],
          [x + 0.036, y + 0.03, z, 0.022, 0.024],
        ]
    sweep(m, limb, coat, cpu ? 8 : 14)
    const pad = hind ? 0.09 : 0.064
    const first = m.shapes.length
    m.oval([x, 0.022, z], [pad, 0.022, hind ? 0.043 : 0.034], 0x3e3c35, [], 14)
    for (let toe = -1; toe <= 1; toe++)
      m.oval(
        [x - pad + 0.019 + 0.012 * Math.abs(toe), 0.011, z + 0.022 * toe],
        [0.032, 0.011, 0.013],
        0x454237,
        [0, 0.14 * toe, 0],
        10
      )
    for (const shape of m.shapes.slice(first)) {
      const p = shape.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + floor(p.getX(i), p.getZ(i)))
      shape.computeVertexNormals()
    }
  }
  attach(mount, 'Лапы мыши на стекле')

  m.curl(
    [
      [0, 0, 0],
      [0.191, -0.033, 0.023],
      [0.412, -0.09, 0.086],
      [0.635, -0.177, 0.194],
      [0.85, -0.242, 0.327],
      [1.04, -0.271, 0.441],
      [1.216, -0.279, 0.511],
      [1.329, -0.27, 0.529],
    ],
    [0.047, 0.039, 0.033, 0.026, 0.019, 0.012, 0.007, 0.001],
    0x272823,
    43,
    8
  )
  const tail = attach(mount, 'Хвост мыши', [5.455, 0.8, 0.36])
  const fur = (x, y, z) => coat(x + 4.823, y + 0.746, z + 0.36)
  const nose = [-0.467, -0.092, 0]
  const muzzle = sweep(
    m,
    [
      [-0.471, -0.091, 0, 0.019, 0.025],
      [-0.433, -0.086, 0, 0.039, 0.048],
      [-0.368, -0.066, 0, 0.06, 0.071],
      [-0.305, -0.037, 0, 0.086, 0.099],
      [-0.239, -0.007, 0, 0.112, 0.127],
      [-0.169, 0.015, 0, 0.143, 0.149],
      [-0.098, 0.017, 0, 0.158, 0.162],
      [-0.024, 0.01, 0, 0.149, 0.15],
      [0.075, 0.002, 0, 0.099, 0.106],
      [0.121, 0, 0, 0.021, 0.023],
    ],
    fur,
    cpu ? 12 : 22
  )
  m.wash(muzzle, [613.8, 768.5, 8.7, 5.8], 0.19)
  m.oval(nose, [0.026, 0.022, 0.028], 0x252823, [], 12)
  for (const s of [-1, 1]) {
    m.oval([-0.254, 0.03, 0.126 * s], [0.034, 0.029, 0.019], 0x121713, [0, -0.42 * s, 0], 14)
    m.oval([-0.265, 0.039, 0.139 * s], [0.006, 0.005, 0.004], 0x77786a, [], 9)
    for (let j = -1; j <= 1; j++)
      m.curl(
        [
          [-0.402, -0.064 + 0.012 * j, 0.051 * s],
          [-0.421, -0.066 + 0.025 * j, 0.126 * s],
          [-0.452 + 0.047 * j, -0.06 + 0.036 * j, (0.205 - 0.025 * Math.abs(j)) * s],
        ],
        [0.0028, 0.0019, 0.0007],
        0x6c6c60,
        9,
        4
      )
  }
  const head = attach(mount, 'Мышь принюхивается', [4.823, 0.746, 0.36])
  head.userData.foley = {
    profile: ['brush', 7.6, 0.076, 3 * sniffPeriod, 1.64],
    point: nose,
    cue: [3 * sniffPeriod, 0.12],
    event: true,
  }
  const ears = []
  const pinna = color(0x48453c),
    fold = color(0x252a24)
  for (const side of [-1, 1]) {
    const lean = side > 0 ? 1 : -0.47
    const cup = (x, y) => Math.exp(-(((x - 0.49 * y * lean) / 0.029) ** 2 + ((y - 0.105) / 0.073) ** 2))
    const inner = (z) => clamp((z * side - 0.022) / 0.031)
    const ear = sweep(
      m,
      [
        [0, 0, 0, 0.035, 0.024],
        [0.022 * lean, 0.044, 0.019 * side, 0.047, 0.028],
        [0.047 * lean, 0.084, 0.028 * side, 0.057, 0.031],
        [0.071 * lean, 0.128, 0.034 * side, 0.056, 0.028],
        [0.09 * lean, 0.164, 0.034 * side, 0.043, 0.022],
        [0.104 * lean, 0.188, 0.026 * side, 0.023, 0.013],
        [0.106 * lean, 0.199, 0.019 * side, 0.003, 0.005],
      ],
      (x, y, z) => tint.copy(fold).lerp(pinna, (1 - 0.83 * cup(x, y)) * inner(z)),
      cpu ? 9 : 16
    )
    const p = ear.attributes.position
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i)
      p.setZ(i, z - 0.015 * side * cup(p.getX(i), p.getY(i)) * inner(z))
    }
    ear.computeVertexNormals()
    ears.push(attach(head, 'Ухо мыши', [-0.12 + (side > 0 ? 0.034 : -0.027), 0.107, 0.117 * side]))
  }

  function sniff(phase) {
    const inhale = pulse(phase, 0.055, 0.119, 0.25, 0.55),
      twitch = inhale * Math.sin(30 * (phase - 0.088)),
      listen = pulse(phase, 1.95, 2.24, 2.44, 2.89)
    head.position.x = 4.823 - 0.019 * inhale
    head.position.y = 0.746 + 0.013 * twitch + 0.015 * listen
    head.rotation.z = 0.045 * twitch - 0.029 * inhale - 0.032 * listen
    head.rotation.y = -0.035 * inhale + 0.096 * listen
    ears[0].rotation.x = -0.095 * pulse(phase, 1.92, 2.08, 2.16, 2.56)
    ears[1].rotation.z = 0.084 * pulse(phase, 2.09, 2.25, 2.33, 2.69)
    tail.rotation.set(0, 0.022 * listen, 0.018 * pulse(phase, 2.17, 2.44, 2.61, 3.08))

    const expansion = 0.019 * inhale + 0.012 * pulse(phase, 2.66, 3.07, 3.3, 4.04)
    for (let i = 0; i < ribs.count; i++) {
      const at = 3 * i
      const breath = expansion * lift[i]
      ribs.array[at + 1] = rest[at + 1] + breath
      ribs.array[at + 2] = rest[at + 2] + 2 * breath * (rest[at + 2] - 0.36)
    }
    ribs.needsUpdate = true
  }
  return { head, nose, sniff }
}

export default function (w) {
  const fruit = w.scene.getObjectByName('Стеклянный шар на плоде')
  if (!fruit || !w.film) return
  openNeck(fruit.geometry)
  const lip = 5.57,
    axisY = 1.18,
    mouthRadius = 0.793,
    rootRadius = 0.83,
    length = 3.06,
    boreSides = w.cpu ? 28 : 40
  const bore = new T.CylinderGeometry(mouthRadius, rootRadius, length, boreSides, 1, true)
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
  const body = m.place()
  // The paws rest on the same facets as the visible inner wall.
  const step = (2 * Math.PI) / boreSides
  const floor = (x, z) => {
    const radius = mouthRadius + ((rootRadius - mouthRadius) * (lip - x)) / length
    const a = Math.floor(Math.asin(z / radius) / step) * step,
      b = a + step
    const along = (z / radius - Math.sin(a)) / (Math.sin(b) - Math.sin(a))
    return axisY - radius * T.MathUtils.lerp(Math.cos(a), Math.cos(b), along)
  }
  const { head, nose, sniff } = mouse(m, body, floor)
  const { head: face, express } = watcher(m)
  body.add(face)
  const muzzlePoint = new T.Vector3()
  const inverseFace = new T.Matrix4()
  w.animate.push((t) => {
    const phase = t % sniffPeriod
    sniff(phase)
    const gaze = pulse(phase, 0.12, 0.4, 0.88, 1.69)
    const attention = pulse(phase, 0.31, 0.84, 1.19, 2.08)
    // The eyes reach the moving muzzle first. A blink releases the stare.
    face.rotation.set(0.044 * attention, 1.02 + 0.091 * attention, 0.024 * Math.sin(0.83 * t))
    head.updateMatrix()
    face.updateMatrix()
    muzzlePoint
      .set(...nose)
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
