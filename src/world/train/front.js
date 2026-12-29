import { BufferAttribute, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { sweep } from '../sculpt.js'

// The twig rides high over the parting and dips behind the ears. Measure
// the outer locks across that sloping plane in the portrait's own frame.
function hairline(a) {
  const { position, joints } = a.o.geometry.attributes
  const v = new Vector3()
  const radii = new Array(32).fill(0)
  const height = (x, z) => 0.51 + 0.25 * z - 0.038 * x
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== a.body.face.slot || joints.getY(i) !== 2) continue
    v.fromBufferAttribute(position, i).applyMatrix4(a.b[29])
    const x = v.x,
      z = v.z + 0.057
    const dy = v.y - height(x, z)
    if (Math.abs(dy) > 0.067) continue
    const k = (32 + Math.round((32 * Math.atan2(x, z)) / TAU)) % 32
    radii[k] = Math.max(radii[k], Math.hypot(x, z) + dy * (v.y - 0.14))
  }
  return radii.map((r, i) => {
    const a = (i * TAU) / 32
    const radius = 0.5 * r + 0.25 * (radii[(i + 31) % 32] + radii[(i + 1) % 32]) + 0.009
    const x = radius * Math.sin(a),
      z = radius * Math.cos(a)
    return [x, height(x, z), z - 0.057]
  })
}

function myrtle(w, a) {
  const m = new Model(w, a.u, a.v, 'Миртовый венок')
  const twig = hairline(a)
  m.curl([...twig, twig[0]], [0.024, 0.019, 0.026, 0.021, 0.024], 0x67522a, 76, 7)
  for (let i = 0; i < twig.length; i += 2) {
    const angle = (TAU * i) / twig.length
    const side = i % 4 ? -1 : 1
    const along = new Vector3(...twig[(i + 1) % 32]).sub(new Vector3(...twig[(i + 31) % 32])).normalize()
    const outward = new Vector3(Math.sin(angle), 0.29, Math.cos(angle))
    const blade = [0.006, 0.041, 0.051, 0.032, 0.001].map((width, j) => {
      const t = j / 4
      const point = new Vector3(...twig[i])
        .addScaledVector(along, t * (0.205 + 0.031 * Math.sin(i)))
        .addScaledVector(outward, 0.016 + 0.038 * Math.sin(t * Math.PI))
      point.y += t * (side > 0 ? 0.134 : -0.078)
      return [...point.toArray(), width, 0.009]
    })
    const dye = color(side > 0 ? 0x76813c : 0x445b37)
    sweep(
      m,
      blade,
      (x, y, z, j) => dye.clone().multiplyScalar([1.61, 1.16, 0.89, 0.51, 0.67, 0.85, 1.04, 1.21][j % 8]),
      8,
      outward.toArray()
    )
  }
  // Two unequal loops of golden thread catch the ends at the right temple.
  const [x, y, z] = twig[26]
  for (const d of [-0.82, 1]) {
    m.curl(
      [
        [x, y, z],
        [x - 0.1, y + 0.071 * d, z - 0.104],
        [x - 0.133, y + 0.149 * d, z - 0.119],
        [x - 0.094, y + 0.118 * d, z - 0.039],
        [x - 0.022, y, z],
      ],
      [0.015, 0.012, 0.016],
      d < 0 ? 0xb1803d : 0xdab665,
      17,
      6
    )
  }
  m.oval([x - 0.035, y, z + 0.012], [0.038, 0.051, 0.043], 0xe7c26e, [], 10)
  m.oval([x - 0.062, y + 0.017, z + 0.026], [0.011, 0.016, 0.014], 0xffefc8, [], 7)
  const wreath = m.mesh(w.flesh)
  const g = bind(wreath.geometry.applyMatrix4(a.b[28]), a.body.face.slot)
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  wreath.name = m.name
  wreath.onBeforeRender = a.o.onBeforeRender
  a.o.add(wreath)
}

export function front(w, a) {
  a.o.name = 'Всадник в миртовом венке'
  const { b } = a
  // Tanned cheeks, deep-set eyes, a long bridge and a broad jaw.
  b[27].elements.splice(0, 8, 0.43, 0.45, 0.62, 0.16, -0.28, 0.65, -0.27, -0.58)
  b[30].fromArray([
    0.32, 0.74, 0.38, 0.47, -0.49, 0.73, 0.47, 0.28, 0, 0.84, -0.69, -0.53, -0.71, 0.36, -0.48, 0.62,
  ])
  b[31].elements.splice(0, 8, 0.37, -0.42, -0.66, 0.63, -0.81, -0.64, 0.51, 0)
  b[31].elements[13] = 1
  // He turns to his left before the pillion rider answers.
  // Hold the elbow back as the shoulder rolls over the planted wrist.
  a.elbowDirection = { [-1]: [-0.59, -1, -0.12] }
  a.character = {
    name: a.o.name,
    cue: [17.9, 4.1],
    voice: 'chuckle',
    rate: 0.92,
    look: 1.27,
    pitch: -0.08,
    brace: 0.42,
    clutch: 0.56,
    breath: 3.84,
  }
  myrtle(w, a)
}
