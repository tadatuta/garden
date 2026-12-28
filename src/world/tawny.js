import * as T from 'three'
import { Forms } from '../forms.js'
import { color, randomSeed, TAU } from '../paint.js'
import { blink, pulse } from './rig.js'
import { sweep } from './sculpt.js'

const soot = 0x302d29,
  umber = 0x4a4640,
  ash = 0x77746d,
  pale = 0xa6a298

// Soft light from the oculus falls across the front feathers. The mantle
// and the feet low on the sill pick up considerably less of it.
function plumage(base, light, head = false) {
  const ground = color(base),
    tips = color(light),
    dye = new T.Color()
  const feather = (x, y, z) => {
    const row = y * 26 + 0.58 * Math.sin(16 * x + 7 * z)
    const shaft = Math.cos(x * 41 + z * 34 + y * 3 + Math.sin(row * 0.53))
    const bar = Math.cos(row + 1.52 * shaft)
    const dash = Math.max(shaft, 0) ** 3 * (0.5 + 0.5 * bar)
    const mottling = 0.5 + 0.5 * Math.sin(13 * x + 19 * y - 11 * z + 2.1 * Math.cos(9 * z))
    const falloff =
      0.53 +
      0.32 * T.MathUtils.smoothstep(z, -0.37, 0.46) +
      0.15 * (head ? 1 : T.MathUtils.smoothstep(y, -0.62, 0.33))
    return dye
      .copy(ground)
      .lerp(tips, 0.11 + 0.42 * dash + 0.23 * mottling)
      .multiplyScalar(falloff)
  }
  return feather
}

// Gliding the upper lid over the cornea keeps the iris round throughout a blink.
function eyelid(w) {
  const cols = w.cpu ? 10 : 18,
    rows = w.cpu ? 4 : 7,
    vertices = new Float32Array((rows + 1) * (cols + 1) * 3),
    indices = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const n = j * (cols + 1) + i
      indices.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2)
    }
  const f = new Forms(),
    g = new T.BufferGeometry().setIndex(indices)
  g.setAttribute('position', new T.BufferAttribute(vertices, 3))
  g.boundingSphere = new T.Sphere(new T.Vector3(), 0.12)
  let previous
  const update = (lid) => {
    if (previous === lid) return
    previous = lid
    let i = 0
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        const a = 0.06 + (Math.PI - 0.12) * (k / cols)
        const b = 1.34 - (0.74 + 2.08 * lid) * (j / rows)
        vertices[i++] = -0.114 * Math.cos(a)
        vertices[i++] = 0.106 * Math.sin(a) * Math.sin(b)
        vertices[i++] = 0.057 * Math.sin(a) * Math.cos(b)
      }
    g.attributes.position.needsUpdate = true
    g.computeVertexNormals()
  }
  update(0)
  const dye = color(0x655f53),
    edge = color(soot),
    tint = new T.Color()
  f.ink(g, (x, y, z, i) => tint.copy(dye).lerp(edge, i >= rows * (cols + 1) ? 0.77 : 0.17))
  const mesh = new T.Mesh(g, w.paints[0])
  mesh.name = 'Верхнее веко'
  return { mesh, update }
}

export function tawny(w) {
  const r = randomSeed(137),
    bird = new T.Group(),
    f = new Forms(),
    mantle = plumage(0x383532, ash),
    breast = plumage(0x444440, pale),
    flight = plumage(0x3c3a36, 0xa09e98),
    headInk = plumage(0x494741, 0x8d8980, true),
    dye = new T.Color()
  bird.name = 'Неясыть у источника'
  bird.position.set(0, 3.61, -8.145)
  bird.scale.setScalar(0.68)
  bird.rotation.y = -0.47

  // Breast and mantle share the same surface. The pale dashes follow
  // the grain of the plumage as it turns under the belly.
  f.oval(
    [-0.024, -0.036, 0.021],
    [0.494, 0.731, 0.532],
    (x, y, z) => dye.copy(mantle(x, y, z)).lerp(breast(x, y, z), T.MathUtils.smoothstep(z, 0.03, 0.51)),
    [-0.23, 0, 0.09],
    72
  )
  for (let i = -2; i <= 2; i++)
    sweep(
      f,
      [
        [i * 0.041, -0.45, -0.34, 0.069, 0.038],
        [i * 0.052, -0.65, -0.43, 0.065, 0.036],
        [i * 0.061, -0.812 + Math.abs(i) * 0.013, -0.53, 0.018, 0.013],
      ],
      mantle,
      11
    )

  for (const d of [-1, 1]) {
    const folded = new Forms()
    folded.oval(
      [d * 0.367 + 0.018, -0.064, -0.068],
      [0.179, 0.603, 0.364],
      (x, y, z) => flight(d * x + y * 0.28, y, z),
      [0.42, 0, 0.111 * d],
      55
    )
    for (let i = 0; i < 7; i++) {
      const x = d * (0.432 - 0.008 * i),
        z = 0.183 - i * 0.062
      sweep(
        folded,
        [
          [x, 0.239, z, 0.054, 0.079],
          [x + d * 0.047, -0.098, z - 0.079, 0.054, 0.077],
          [x - d * 0.021, -0.429, z - 0.199, 0.045, 0.064],
          [x - d * 0.124, -0.667 - i * 0.014, z - 0.288, 0.009, 0.012],
        ],
        flight,
        12
      )
    }
    const wing = folded.mesh(w.paints[0])
    wing.name = 'Сложенное крыло'
    wing.userData.wing = d
    wing.position.set(0.455 * d, 0.25, 0.028)
    wing.geometry.translate(-wing.position.x, -wing.position.y, -wing.position.z)
    bird.add(wing)
    w.animate.push((t) => {
      const phase = t % 14.73
      const resettle = 0.051 * pulse(phase, 8.31 + 0.12 * d, 8.72 + 0.12 * d, 8.83, 9.22)
      wing.rotation.z = d * (0.012 + 0.007 * Math.cos(2.12 * t + 0.13 * d) + resettle)
      wing.rotation.x = resettle * 0.61
    })
    // Two forward toes and a reversible outer toe grip the inner bevel.
    f.oval([d * 0.201, -0.636, 0.043], [0.131, 0.171, 0.116], mantle, [], 18)
    const leg = 0x625b51
    for (const [spread, toeZ, leftRise, rightRise] of [
      [-0.069, 0.317, 0.091, 0.076],
      [0.006, 0.338, 0.113, 0.081],
      [0.072, 0.236, 0.111, 0.087],
      [-0.028, -0.06, 0.044, 0.069],
    ]) {
      const x = d * (0.201 + spread)
      const front = toeZ > 0,
        rise = d < 0 ? leftRise : rightRise
      f.curl(
        [
          [d * 0.201, -0.683, 0.109],
          [x, -0.746 + rise * 0.6, (toeZ + 0.109) / 2],
          [x + spread * d * 0.21, -0.805 + rise, toeZ],
          [x + spread * d * 0.22, -0.835 + rise, toeZ - 0.015],
        ],
        [0.037, 0.031, 0.024, 0.012],
        leg,
        13
      )
      const clawX = x + spread * d * 0.22
      f.curl(
        [
          [clawX, -0.815 + rise, toeZ],
          [clawX, -0.843 + rise, toeZ + (front ? 0.013 : -0.013)],
          [clawX, -0.871 + rise, toeZ - 0.023],
        ],
        [0.019, 0.014, 0.0015],
        soot,
        10
      )
    }
  }

  bird.add(f.mesh(w.paints[0]))
  const pivot = new T.Group(),
    skull = new Forms(),
    eyes = [],
    lid = eyelid(w)
  pivot.name = 'Голова неясыти'
  pivot.position.set(0, 0.548, 0.118)
  skull.oval([-0.03, -0.012, -0.039], [0.519, 0.406, 0.432], headInk, [-0.12, 0, 0.035], 54)
  for (const d of [-1, 1]) {
    const x = d * 0.186,
      disc = -0.018
    skull.oval([x, disc, 0.298], [0.241, 0.259, 0.133], soot, [0, d * 0.32, -d * 0.16], 44)
    skull.oval(
      [x - d * 0.008, disc + 0.005, 0.311],
      [0.221, 0.238, 0.129],
      umber,
      [0, d * 0.32, -d * 0.16],
      43
    )
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * TAU + r(-0.022, 0.022),
        dx = Math.cos(a),
        dy = Math.sin(a),
        length = r(0.191, 0.23)
      const p = (k, z) => [x + d * dx * k * 0.91, disc + dy * k, z - 0.34 * dx * k]
      const fibre = color(ash).lerp(color(umber), r(0.37, 0.76) + 0.1 * (1 - dy))
      skull.curl([p(0.076, 0.422), p(0.145, 0.428), p(length, 0.371)], [0.004, 0.009, 0.002], fibre, 9, 5)
    }
    skull.oval([x, 0.015, 0.424], [0.116, 0.111, 0.046], soot, [0, d * 0.18], 31)
    const socket = new T.Group(),
      globe = new Forms(),
      iris = color(0xa69a4f),
      pupil = color(0x171614),
      dye = new T.Color()
    socket.position.set(x, 0.018, 0.458)
    socket.rotation.y = 0.082 * d
    globe.oval(
      [0, 0, 0],
      [0.096, 0.091, 0.05],
      (px, py, pz) => {
        const radius = Math.hypot(px, py)
        const rim =
          T.MathUtils.smoothstep(radius, 0.054, 0.065) * (1 - T.MathUtils.smoothstep(radius, 0.08, 0.089))
        return dye.copy(pupil).lerp(iris, rim * (0.84 + 0.16 * Math.sin(46 * px - 54 * py + 11 * pz)))
      },
      [],
      48
    )
    globe.oval([-0.021, 0.026, 0.047], [0.0055, 0.0068, 0.0028], 0xb7af87, [], 12)
    const eye = globe.mesh(w.paints[0])
    eye.name = 'Глаз неясыти'
    socket.add(eye, lid.mesh.clone())
    pivot.add(socket)
    eyes.push(eye)
  }
  for (let i = 0; i < 53; i++) {
    const x = r(-0.395, 0.343),
      y = r(0.187, 0.365),
      k = 1 - ((x + 0.03) / 0.519) ** 2 - ((y + 0.012) / 0.417) ** 2
    if (k > 0.11)
      skull.oval(
        [x, y, 0.43 * Math.sqrt(k) - 0.042],
        [0.011, 0.028, 0.01],
        i % 5 ? 0x69665d : ash,
        [-0.57, x, -0.9 * x],
        9
      )
  }
  sweep(
    skull,
    [
      [0, 0.084, 0.396, 0.035, 0.029],
      [0, 0.005, 0.453, 0.037, 0.039],
      [0, -0.067, 0.504, 0.027, 0.038],
      [0, -0.125, 0.499, 0.016, 0.023],
      [0, -0.173, 0.469, 0.002, 0.003],
    ],
    (x, y) =>
      color(0xa99e66).lerp(
        color(soot),
        T.MathUtils.smoothstep(Math.abs(x), 0.005, 0.048) * 0.66 + Math.max(0, -y * 1.8)
      ),
    17
  )
  pivot.add(skull.mesh(w.paints[0]))
  bird.voiceAnchor = new T.Object3D()
  bird.voiceAnchor.position.set(0, -0.082, 0.522)
  pivot.add(bird.voiceAnchor)
  bird.add(pivot)
  w.scene.add(bird)

  const visitor = new T.Vector3()
  w.animate.push((t, eye) => {
    const phase = t % 14.73
    const turn = pulse(phase, 4.6, 5.11, 5.62, 6.43)
    const glance = pulse(phase, 4.44, 4.59, 5.62, 6.38)
    const survey = pulse(phase, 11.41, 11.89, 12.26, 12.85)
    let yaw = 0.235,
      pitch = -0.045
    if (eye && glance > 0) {
      bird.worldToLocal(visitor.copy(eye)).sub(pivot.position)
      const reach =
        T.MathUtils.smoothstep(visitor.z, 0.5, 1.8) *
        (1 - T.MathUtils.smoothstep(visitor.length(), 4.5, 7.2))
      const toward = Math.atan2(visitor.x, visitor.z) + 0.073
      const down = Math.atan2(-visitor.y, Math.hypot(visitor.x, visitor.z)) - 0.116
      yaw = T.MathUtils.lerp(yaw, T.MathUtils.clamp(toward, -0.18, 0.37), reach)
      pitch = T.MathUtils.lerp(pitch, T.MathUtils.clamp(down, -0.1, 0.18), reach)
    }
    pivot.rotation.set(
      0.116 + pitch * turn + 0.079 * survey,
      -0.073 + yaw * turn - 0.14 * survey,
      0.125 - 0.048 * turn + 0.027 * survey,
      'YXZ'
    )
    for (const globe of eyes)
      globe.rotation.set(pitch * (glance - turn) * 0.68, yaw * (glance - turn) * 0.61, 0)
    lid.update(blink(t, 92))
  })
}
