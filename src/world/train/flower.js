import { BufferAttribute, MathUtils, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { rings } from '../sculpt.js'

// The broad pendant lobes have thickness, a rolled outer edge and a
// cooler inner surface. Lay the paint down along each individual fan.
function fan(m, j, rows, sides) {
  const angle = (j * TAU) / 5 - 0.024
  const length = [1.146, 0.876, 0.956, 1.065, 1.027][j]
  const edge = color(0x581d13),
    vermilion = color(0xb93818),
    gold = color(0xe77139)
  const g = rings(
    m,
    rows,
    sides,
    (i, a) => {
      const t = Math.sin((1.569 * i) / (rows - 1)),
        w = Math.sin(a),
        side = Math.cos(a)
      const lobe = Math.sqrt(Math.max(0, 1 - t ** 4))
      const fan = (0.692 + 0.121 * Math.sin(3.7 * t)) * lobe
      const q = angle + w * fan + 0.049 * t
      const swell = 0.214 * Math.sin(2.41 * t) + 0.036 * t
      const curl = (0.015 * Math.cos(7 * w + t) + 0.061 * w * w * t) * lobe
      const lift = Math.max(0, Math.sin(q)) ** 3 * t * t
      const radius = swell + curl + (0.027 + 0.024 * t) * side * lobe + 0.097 * lift + (j % 2) * 0.035
      return [
        -(0.682 + radius) * Math.sin(q) - 0.075 * t * t,
        -length * t +
          0.23 * lift +
          0.076 * t * w * w * lobe ** 2 +
          (0.047 * Math.cos(q * 2) - 0.076 * Math.sin(q) + 0.03 * Math.sin(7 * q)) * (1 - t) ** 3,
        (0.465 + radius * 0.98) * Math.cos(q),
      ]
    },
    0x8f240d
  )
  const paint = g.attributes.color
  const art = new BufferAttribute(new Float32Array(3 * paint.count), 3)
  for (let k = 0; k < paint.count; k++) {
    const t = Math.floor(k / sides) / (rows - 1)
    const a = (TAU * k) / sides,
      w = Math.sin(a),
      s = Math.cos(a)
    const seam = MathUtils.smoothstep(s, 0.14, 0.96)
    const grain = 0.05 * Math.cos(29 * w + 1.6 * t + j) + 0.03 * Math.cos(63 * w - 3 * t)
    const vein = Math.exp(-((w + 0.051 * Math.sin(3 * t)) ** 2) * 237)
    const shade = edge
      .clone()
      .lerp(vermilion, (0.29 + 0.64 * seam) * (0.72 + 0.3 * Math.sin(t * 3)) + grain)
    shade.lerp(gold, 0.126 * vein + 0.081 * Math.max(0, s) * Math.sin(t * 3.1))
    paint.setXYZ(k, shade.r, shade.g, shade.b)
    // One patch of red inside the central lobe, clear of arms and grass.
    art.setXYZ(k, (860.4 + 5.2 * w - 432) / 944, 1 - (500.8 + 13.7 * t) / 1024, 0.327 * seam)
  }
  g.setAttribute('art', art)
}

export function flower(w, rider, group) {
  const a = rider.actor,
    b = a.pillion
  // Keep both sets of hands in the moving barrel frame at distant LODs.
  a.trackMount = b.trackMount = true
  a.mount.beast.bounds = [
    [-0.64, 0, 0.718, 3.25],
    [-0.165, 0, 0.67, 3.45],
  ]
  const m = new Model(w, 860, 498, 'Пять лепестков над двумя всадниками')
  for (let j = 0; j < 5; j++) fan(m, j, w.cpu ? 21 : 34, w.cpu ? 32 : 56)
  const centre = new Vector3(-0.389, a.seat.y + 1.305, 0)
  const bell = m.place(1, 0, 0, 0)
  group.add(bell)
  // The bent filament arches from the near rim through the two
  // clasped hands. Small anthers hang on the returning spur.
  const reed = new Model(w, 860, 498, 'Усик с поникшей кистью')
  const carmine = 0x782812
  reed.curl(
    [
      [0.643, -0.158, 0.451],
      [0.72, 0.051, 0.237],
      [0.665, 0.221, 0.012],
      [0.36, 0.314, 0],
      [0.098, 0.243, 0],
      [0.052, 0.056, 0],
      [-0.046, 0.047, 0],
      [-0.207, -0.049, 0],
      [-0.36, -0.277, -0.041],
    ],
    [0.045, 0.032, 0.027, 0.026, 0.021, 0.006],
    (x, y) => color(carmine).lerp(color(0xd69546), 0.52 * y + 0.15),
    37,
    9
  )
  reed.curl(
    [
      [0.117, 0.26, 0],
      [-0.035, 0.139, 0.043],
      [-0.183, 0.153, 0.069],
      [-0.255, 0.082, 0.091],
    ],
    [0.018, 0.013, 0.01, 0.005],
    carmine,
    16,
    6
  )
  for (let i = 0; i < 11; i++) {
    const x = 0.046 * Math.cos(i * 2.4),
      z = 0.047 * Math.sin(i * 2.4)
    reed.oval(
      [-0.25 + x, 0.072 - 0.026 * Math.sin(i * 8), 0.094 + z],
      [0.019, 0.032, 0.018],
      i % 3 === 0 ? 0xc78a39 : 0x892e1e,
      [x * 12, 0, z * 18],
      7
    )
  }
  const stem = reed.place(1, 0, 0, 0)
  group.add(stem)
  const left = new Vector3(),
    right = left.clone()
  const follow = (t) => {
    const barrel = a.mount.b[1]
    bell.position.copy(centre).applyMatrix4(barrel)
    bell.quaternion.setFromRotationMatrix(barrel)
    for (const arm of b.body.arms) {
      const point = arm.d < 0 ? left : right
      point
        .fromArray(arm.knuckle)
        .applyMatrix4(b.b[arm.id + 2])
        .applyMatrix4(b.o.matrix)
    }
    stem.position.lerpVectors(left, right, 0.5)
    stem.quaternion.copy(bell.quaternion)
    stem.rotation.z += 0.037 * Math.sin(2.71 * t) + 0.061 * b.character.braced
  }
  ;(w.afterHands ??= []).push(follow)
  bell.position.copy(centre)
  stem.position.set(-0.756, b.seat.y + 1.295, 0)
}
