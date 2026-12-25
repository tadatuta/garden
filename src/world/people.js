import { attach, chain, bind, assign } from './rig.js'
import { individuality } from './individuality.js'
import { act } from './acting.js'
import * as T from 'three'
import { Model, ivory, gold, brown } from './art.js'
import { X, Z, base } from './map.js'
import { portrait, skins } from './portrait.js'
import { skinCage } from './anatomy.js'
import { rings, sweep, blend, tone } from './sculpt.js'
import { clamp } from '../paint.js'

// The hand follows the plane of the wrist, including the arc of the
// knuckles. The digits taper separately and curl towards the palm.
export function hand(m, elbow, wrist, sign, skin, bent, spread = 1) {
  const p = new T.Vector3(...wrist),
    dir = p
      .clone()
      .sub(new T.Vector3(...elbow))
      .normalize()
  if (wrist[1] < 0.095) dir.set(0.26, -0.172, 0.95).normalize()
  const axis = Math.abs(dir.z) > 0.93 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1)
  const inward = new T.Vector3().crossVectors(axis, dir).normalize().multiplyScalar(-sign)
  const across = new T.Vector3().crossVectors(inward, dir).normalize().multiplyScalar(sign)
  const v = (l, d, t) =>
    p.clone().addScaledVector(dir, l).addScaledVector(across, d).addScaledVector(inward, t).toArray()
  sweep(
    m,
    [
      [...v(-0.023, 0, 0), 0.025, 0.021],
      [...wrist, 0.029, 0.021],
      [...v(0.043, 0, 0), 0.039, 0.022],
      [...v(0.081, 0, 0.005), 0.041, 0.016],
      [...v(0.094, 0, 0.009), 0.032, 0.013],
      [...v(0.1, 0, 0.013), 0.014, 0.003],
    ],
    skin,
    8,
    inward.toArray()
  )
  for (let j = 0; j < 4; j++) {
    const a = (j - 1.5) * 0.0185,
      h = [0.069, 0.083, 0.081, 0.066][j],
      bend = bent ? 0.041 : 0.014
    m.curl(
      [
        v(0.079, a, 0),
        v(0.104, a * 1.03, 0.006),
        v(0.129, a * (1.03 + 0.11 * spread), bend * 0.36),
        v(0.092 + h, a * (1.03 + 0.23 * spread), bend),
      ],
      [0.011, 0.009, 0.0091, 0.0075, 0.0078, 0.0036],
      skin,
      11,
      6
    )
    // A translucent ochre nail plane and a ridge across the second phalanx.
    const nail = [0.066 + h, 0.079 + h, 0.087 + h].map((at, i) =>
      v(at, a * (1.03 + (0.16 + i * 0.026) * spread), bend * (0.703 + 0.119 * i) - 0.0068)
    )
    m.curl(nail, [0.0013, 0.0042, 0.001], tone(skin, 1.072), 6, 5)
    m.oval(v(0.125, a * (1.03 + 0.087 * spread), bend * 0.35), [0.0097, 0.01, 0.009], skin, [], 8)
  }
  m.curl(
    [v(0.029, -0.021, 0.002), v(0.055, -0.04, 0.007), v(0.084, -0.051, 0.021), v(0.107, -0.054, 0.037)],
    [0.019, 0.017, 0.012, 0.007],
    skin,
    8,
    5
  )
}
function leg(m, c, hip, knee, ankle, kneel, d) {
  const [x, y, z] = knee
  const row = (a, b, t, r, w, dx = 0, dz = 0) => {
    const p = blend(a, b, t)
    return [p[0] + dx, p[1], p[2] + dz, r, w]
  }
  sweep(
    m,
    [
      row(hip, knee, -0.22, 0.026, 0.043),
      row(hip, knee, -0.13, 0.077, 0.084),
      row(hip, knee, 0.036, 0.099, 0.113),
      row(hip, knee, 0.233, 0.101, 0.112),
      row(hip, knee, 0.415, 0.096, 0.103, 0.008 * d, 0.011),
      row(hip, knee, 0.71, 0.073, 0.079, -0.004 * d, 0.012),
      row(hip, knee, 0.91, 0.062, 0.068),
      [x, y, z, 0.061, 0.067],
      row(knee, ankle, 0.117, 0.051, 0.061),
      row(knee, ankle, 0.287, 0.067, 0.073, 0.008 * d, -0.019),
      row(knee, ankle, 0.437, 0.065, 0.06, 0.009 * d, -0.015),
      row(knee, ankle, 0.69, 0.048, 0.049, 0, -0.007),
      row(knee, ankle, 0.92, 0.029, 0.035),
      [...ankle, 0.035, 0.038],
      row(knee, ankle, 1.103, 0.028, 0.029),
      row(knee, ankle, 1.16, 0.006, 0.008),
    ],
    c,
    16,
    [0.06 * d, 0, 1]
  )
  const [cx, cy, cz] = ankle,
    dir = kneel ? -1 : 1
  // Heel, arch, forefoot and the taper of the toes.
  sweep(
    m,
    [
      [-0.069, -0.03, 0.024, 0.019],
      [-0.046, -0.032, 0.044, 0.046],
      [0.008, -0.016, 0.041, 0.069],
      [0.064, -0.031, 0.039, 0.045],
      [0.114, -0.046, 0.057, 0.029],
      [0.146, -0.049, 0.054, 0.025],
      [0.174, -0.059, 0.034, 0.015],
    ].map(([t, y, r, w]) => [cx + t * d * 0.13, cy + y, cz + dir * t, r, w]),
    c,
    10,
    [0, 1, 0]
  )
  if (!kneel)
    for (let j = 0; j < 5; j++) {
      m.oval(
        [cx + d * (j * 0.019 - 0.019), cy - 0.062, cz + 0.17 - j * 0.005],
        [0.012, 0.015, 0.028 - j * 0.002],
        c,
        [],
        7
      )
    }
}

function arm(m, shoulder, elbow, wrist, hide, c, d, bent) {
  const t = (v, r, w = r) => [...blend(shoulder, elbow, v), r, w],
    f = (v, r, w = r) => [...blend(elbow, wrist, v), r, w]
  sweep(
    m,
    [
      t(-0.202, 0.016),
      t(-0.178, 0.038),
      t(-0.119, 0.057),
      t(-0.055, 0.067),
      t(0.055, 0.071),
      t(0.158, 0.075, 0.077),
      t(0.332, 0.061, 0.066),
      t(0.55, 0.056, 0.065),
      t(0.845, 0.041, 0.043),
      t(0.99, 0.045),
      f(0.14, 0.046, 0.048),
      f(0.28, 0.047, 0.05),
      f(0.58, 0.036, 0.038),
      f(0.89, 0.024, 0.026),
      f(1, 0.024, 0.021),
      f(1.03, 0.017),
    ],
    hide,
    20,
    [0.15, 0, 1]
  )
  hand(m, elbow, wrist, d, c, bent)
}
function sculpt(m, pose, k) {
  const c = skins[k],
    ride = pose === 'ride',
    sit = pose === 'sit',
    kneel = pose === 'kneel',
    swim = pose === 'swim',
    stoop = pose === 'bend',
    guard = pose === 'guard',
    lift = pose === 'lift',
    reach = pose === 'reach',
    suit = guard ? 0x42404a : c
  const pelvis = ride ? 0.1 : sit ? 0.153 : kneel ? 0.505 : stoop ? 0.79 : 0.923
  const theta = stoop ? 0.858 : ride ? 0.27 : kneel ? 0.2 : sit ? -0.204 : swim ? 0.33 : 0.032
  const turn = k % 2 ? 1 : -1,
    hips = ride || kneel || sit || stoop || lift ? 0 : 0.036 * turn
  const yaw = reach ? -0.251 : sit ? 0.221 : ride ? 0.081 : turn * 0.131
  const dip = reach ? 0.118 : lift ? 0.028 : ride ? -0.035 : turn * -0.073
  // Coordinates follow a curved spine, twisting from hip to shoulder.
  const point = (x, y, z) => {
    const t = clamp(y / 0.528),
      a = yaw * t,
      b = z - x * Math.sin(a) - 0.022 * Math.sin(t * 5.31),
      h = y + t * x * dip
    return [
      x * Math.cos(a) + hips * (1 - t * 1.44) + 0.007 * Math.sin(t * 6.1),
      pelvis + h * Math.cos(theta) - b * Math.sin(theta),
      h * Math.sin(theta) + b * Math.cos(theta),
    ]
  }
  m.body = { pose, hips, pelvis, theta, yaw, dip, arms: [], legs: [] }
  const limbs = []
  const slim = k === 0 || k === 2
  const course = [
    [-0.124, 0.045, 0.047],
    [-0.087, 0.127, 0.11],
    [-0.032, 0.174, 0.139],
    [0.038, 0.188, 0.143],
    [0.099, 0.178, 0.132],
    [0.155, 0.153, 0.121],
    [0.213, slim ? 0.129 : 0.149, 0.109],
    [0.269, 0.147, 0.114],
    [0.341, slim ? 0.157 : 0.178, 0.119],
    [0.398, slim ? 0.161 : 0.184, 0.125],
    [0.449, 0.184, 0.117],
    [0.481, 0.191, 0.101],
    [0.501, 0.19, 0.096],
    [0.519, 0.189, 0.09],
    [0.532, 0.186, 0.082],
    [0.546, 0.169, 0.076],
    [0.557, 0.131, 0.072],
    [0.571, 0.094, 0.07],
    [0.595, 0.059, 0.06],
    [0.659, 0.054, 0.061],
    [0.717, 0.045, 0.048],
  ]
  const bell = (v) => Math.exp(-v * v)
  const trunk = rings(
    m,
    course.length,
    24,
    (i, a) => {
      const [h, r, w] = course[i],
        v = Math.sin(a),
        f = Math.cos(a)
      const relief =
        (slim ? 0.025 : 0.008) *
        Math.exp(-(((h - 0.39) / 0.059) ** 2 + ((Math.abs(v) - 0.454) / 0.34) ** 2))
      const z =
        w * f +
        Math.max(f, 0) * 0.008 * Math.exp(-(((h - 0.5 - 0.04 * Math.abs(v)) / 0.014) ** 2)) +
        Math.max(f, 0) * (relief + 0.011 * Math.exp(-(((h - 0.135) / 0.087) ** 2))) -
        0.023 * Math.max(-f, 0) * Math.exp(-((h / 0.117) ** 2))
      const t = Math.abs(v)
      const chest =
        0.012 * bell((h - 0.386) / 0.059) * bell((t - 0.53) / 0.39) -
        0.009 * bell(t / 0.13) * bell((h - 0.41) / 0.093) -
        0.006 * bell((h - 0.313 + 0.052 * t) / 0.026) -
        0.004 * bell((h - 0.159) / 0.04) * bell(t / 0.16) +
        0.008 * bell((h - 0.235 + 0.107 * t) / 0.054) * bell((t - 0.7) / 0.33) +
        0.011 * bell((h - 0.555 - 0.072 * t) / 0.019) * bell((t - 0.383) / 0.28)
      const back =
        0.012 * bell((t - 0.438) / 0.343) * bell((h - 0.438) / 0.123) -
        0.013 * bell(t / 0.137) +
        0.019 * bell((h - 0.037) / 0.109) * bell((t - 0.423) / 0.356)
      return point(r * v, h, z + f * (f > 0 ? chest : back))
    },
    suit
  )
  const columns = trunk.attributes.position.count / course.length
  chain(trunk, columns, [1, 2, 3], [0.21, 0.816, 1.105])
  const head = point(0, 0.747, 0.037)
  const saddle = [
    [0, -0.002, 0.122],
    [0, -0.068, 0.093],
    [0, -0.115, 0.037],
    [0, -0.113, -0.039],
    [0, -0.055, -0.116],
    [0, -0.002, -0.143],
  ].map(([x, h, z]) => point(x, h, z))
  const pitch = stoop
    ? 0.613
    : lift
      ? -0.432
      : reach
        ? -0.29
        : kneel
          ? -0.137
          : ride
            ? 0.118
            : sit
              ? 0.221
              : turn * 0.09
  portrait(
    m,
    head,
    k,
    [
      pitch,
      yaw + (reach ? 0.498 : sit ? -0.583 : ride ? 0.08 : guard ? -0.12 : turn * (0.181 + k * 0.051)),
      dip + 0.04 * turn,
    ],
    { guard }
  )
  for (const d of [-1, 1]) {
    const hip = [d * 0.092 + hips, pelvis, 0],
      a = d * 0.095
    const knee = ride
      ? [d * 0.427, -0.158, 0.315]
      : sit
        ? [a * 1.57, d > 0 ? 0.294 : 0.472, 0.412]
        : kneel
          ? [a * 1.37, 0.082, 0.128]
          : stoop
            ? [a * 1.43, 0.399, 0.23]
            : [a * 1.27 + hips * 0.5, 0.474, 0.042 + d * 0.11 * turn]
    const ankle = ride
      ? [d * 0.512, -0.538, 0.055]
      : sit
        ? [a * 2, 0.078, d > 0 ? 0.773 : 0.573]
        : kneel
          ? [a * 1.64, 0.09, -0.309]
          : [a * 1.26, 0.081, d * 0.149 * turn]
    const legRoot = m.shapes.length
    leg(m, suit, hip, knee, ankle, kneel, d)
    const thigh = d < 0 ? 19 : 22
    chain(m.shapes[legRoot], 16, [thigh, thigh + 1, thigh + 2], [0.367, 0.556, 0.985])
    assign(m, legRoot + 1, thigh + 2)
    m.body.legs.push({ hip, knee, ankle, thigh, d })
    limbs.push({ g: m.shapes[legRoot], n: 16, cut: 3, side: d, curve: saddle })
    const shoulder = point(d * 0.166, 0.491, 0),
      [x, y, z] = shoulder
    let elbow = [x + d * 0.064, y - 0.303, z - 0.039 - d * turn * 0.054],
      wrist = [x + d * 0.039, y - 0.581, z + 0.086 - d * turn * 0.071]
    if (lift || (reach && d > 0)) {
      elbow = [x + d * 0.132, y + 0.276, z + 0.107]
      wrist = [x + d * 0.021, y + 0.542, z + 0.131]
    } else if (ride) {
      elbow = [d * 0.258, y - 0.258, z + 0.139]
      wrist = [d * 0.119, y - 0.193 + d * 0.034, z + 0.39]
    } else if (sit) {
      elbow = d > 0 ? [0.298, 0.392, -0.217] : [-0.247, 0.491, 0.178]
      wrist = d > 0 ? [0.332, 0.058, -0.236] : [-0.104, 0.428, 0.407]
    } else if (guard && d > 0) {
      elbow = [0.288, y - 0.304, 0.029]
      wrist = [0.313, y - 0.206, 0.247]
    } else if (kneel) {
      elbow = [d * 0.226, y - 0.302, z + 0.092]
      wrist = [d * 0.058, y - 0.171, z + 0.278]
    } else if (swim || pose === 'open' || reach) {
      elbow = [x + d * 0.263, y - 0.138, z + 0.157]
      wrist = [x + d * 0.438, y - 0.068 + d * 0.076, z + 0.364]
    } else if (stoop) {
      elbow = [x + d * 0.067, y - 0.305, z + 0.134]
      wrist = [x - d * 0.036, y - 0.566, z + 0.212]
    }
    const root = m.shapes.length
    arm(m, shoulder, elbow, wrist, suit, c, d, guard || ride)
    const id = d < 0 ? 13 : 16
    const hand = id + 2,
      finger = d < 0 ? 25 : 26
    chain(m.shapes[root], 20, [id, id + 1, hand], [0.37, 0.586, 1.06])
    const knuckle = new T.Vector3(...wrist).lerp(new T.Vector3(...elbow), -0.276)
    for (const g of m.shapes.slice(root + 1))
      bind(g, hand, finger, (x, y, z) =>
        T.MathUtils.smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.085, 0.147)
      )
    m.body.arms.push({ shoulder, elbow, wrist, knuckle: knuckle.toArray(), id, finger, d })
    // The first open ring passes diagonally over the deltoid. Roll the
    // outside up to meet the acromion, leaving room for the armpit.
    const surface = m.shapes[root].attributes.position
    for (let i = 100; i < 120; i++) {
      const outer = clamp(0.47 + 6 * d * (surface.getX(i) - x))
      const direction = elbow[1] > y ? -1 : 1
      const fall = 0.083 * outer - 0.042
      surface.setXYZ(
        i,
        surface.getX(i) + 0.014 * d,
        surface.getY(i) + direction * fall,
        surface.getZ(i) - 0.37 * fall
      )
    }
    limbs.push({ g: m.shapes[root], n: 20, cut: 5, port: d < 0 ? 0 : 1 })
  }
  skinCage(
    m,
    trunk,
    columns,
    3,
    20,
    [
      [15, 9, 6, 7],
      [3, 9, 6, 7],
    ],
    limbs,
    (p, col, bones) => {
      if (guard) return
      const q = p.y - pelvis
      const front = p.z * Math.cos(theta) - q * Math.sin(theta)
      const h = q * Math.cos(theta) + p.z * Math.sin(theta)
      const x = Math.abs(p.x)
      const chest = bell((x - 0.076) / 0.112) * bell((h - 0.4) / 0.19)
      const pit = bell((x - 0.147) / 0.041) * bell((h - 0.384) / 0.078)
      const hollow = bell((h - 0.519 - x * 0.14) / 0.023)
      const shade =
        0.19 * pit +
        0.115 * bell((h - 0.583) / 0.051) * bell(x / 0.113) +
        0.135 * bell((h - 0.02) / 0.088) * bell(x / 0.078) +
        0.058 * hollow * bell(x / 0.13)
      // Anatomical landmarks on the subdivided skin. Undo the inclination
      // of the sitter and shoulder line before tracing clavicle and neck.
      const side = Math.abs(p.x - hips * (1 - clamp(h / 0.528) * 1.44))
      const a = h - p.x * dip
      const forward = front + p.x * Math.sin(yaw)
      // Blend the shoulder cap into the upper arm and pick out the
      // tendon below it. Follow the actual arm axis in the raised poses.
      for (const { shoulder, elbow, d } of m.body.arms) {
        if (p.x * d < 0.085) continue
        const dx = p.x - shoulder[0],
          dy = p.y - shoulder[1],
          dz = p.z - shoulder[2]
        const along =
          (dx * (elbow[0] - shoulder[0]) +
            dy * (elbow[1] - shoulder[1]) +
            dz * (elbow[2] - shoulder[2])) /
          0.32
        const cap = bell((along - 0.026) / 0.084) * bell(dz / 0.097) * clamp(0.26 + d * dx * 10)
        const groove = bell((along - 0.135) / 0.041) * bell((dz - 0.016) / 0.032) * clamp(d * dx * 17)
        p.x += d * (0.011 * cap - 0.004 * groove)
        p.z += dz * cap * 0.105
        col.multiplyScalar(1 + 0.046 * cap - 0.066 * groove)
      }
      const neck = bell(side / 0.076) * bell((a - 0.635) / 0.071)
      col.multiplyScalar(1 - 0.144 * neck)
      col.z *= 1 - 0.056 * neck
      if (a > 0.28 && side < 0.226 && forward > 0.021) {
        const f = clamp(18 * (forward - 0.021)) * clamp((0.226 - side) * 32)
        const bone =
          bell((a - 0.497 - 0.043 * Math.sin(side * 9.5)) / 0.014) * bell((side - 0.086) / 0.091)
        const valley =
          bell((a - 0.521 - 0.049 * Math.sin(side * 9.7)) / 0.021) * bell((side - 0.079) / 0.097)
        const throat = bell((side - 0.021 - (a - 0.535) * 0.27) / 0.014) * bell((a - 0.579) / 0.067)
        const notch = bell(side / 0.025) * bell((a - 0.514) / 0.021)
        const hollow = bell((a - 0.445) / 0.077) * bell((side - 0.153 - 0.39 * (a - 0.451)) / 0.016)
        const z =
          f * (0.0091 * bone + 0.0086 * throat - 0.0043 * valley - 0.007 * notch - 0.0049 * hollow)
        p.z += z * Math.cos(theta)
        p.y -= z * Math.sin(theta)
        col.multiplyScalar(
          1 + f * (0.129 * bone + 0.073 * throat - 0.071 * valley - 0.071 * notch - 0.067 * hollow)
        )
      }
      if (forward < -0.014 && a > 0.2 && a < 0.57) {
        const plane = bell((side - 0.082) / 0.049) * bell((a - 0.43) / 0.105)
        const edge = bell((side - 0.058 - (a - 0.422) * 0.21) / 0.019) * bell((a - 0.41) / 0.091)
        const spine = bell(side / 0.014) * bell((a - 0.39) / 0.17)
        p.z -= 0.009 * plane - 0.004 * spine
        col.multiplyScalar(1 + 0.052 * edge - 0.096 * spine)
      }
      const blush = bones.some(([j]) => j === 19 || j === 20 || j === 22 || j === 23)
        ? 0.114 * bell((p.y - 0.47) / 0.068)
        : 0
      col.multiplyScalar(1 - shade + (front > 0 ? 0.041 : 0.023) * chest)
      col.y *= 1 - blush * 0.73
      col.z *= 1 - blush
    }
  )
  if (guard) {
    m.rod([0.3, 0, 0.325], [0.3, 2.044, 0.325], 0.019, 0.016, brown)
    m.rod([0.3, 2, 0.325], [0.3, 2.29, 0.325], 0.062, 0.001, ivory)
    for (let j = 0; j < 4; j++) m.ring([0.3, 1.989 - 0.03 * j, 0.325], 0.026, 0.011, gold, undefined, 13)
    for (let j = 0; j < 2; j++)
      m.ring([0, 1.52 + j * 0.017, 0], 0.102 - j * 0.014, 0.011, gold, [1.24, 0, 0], 22)
  }
}

export function person(
  w,
  u,
  v,
  s = 1,
  yaw = 0,
  pose = 'stand',
  k = 0,
  y = base(u, v),
  tilt = 0,
  lean = 0
) {
  const cache = (w.poses ??= new Map()),
    key = pose + k
  let o
  if (cache.has(key)) {
    o = cache.get(key).clone()
    w.scene.add(o)
  } else {
    const m = new Model(w, u, v, 'Фигура · ' + pose)
    sculpt(m, pose, k)
    assign(m, 0, 0)
    o = m.place()
    o.geometry.sitter = { ...m.body, face: m.faces[0] }
    o.material = w.flesh
    cache.set(key, o)
  }
  const actor = attach(w, o, act, { body: o.geometry.sitter, pose, u, v, k })
  individuality(actor)
  o.actor = actor
  o.position.set(X(u), y, Z(v))
  const build = pose === 'ride' ? 0 : Math.sin(u * 7.15 + v * 1.337)
  o.scale.set(s * (1 + build * 0.067), s, s * (1 + 0.053 * build))
  o.rotation.set(tilt, yaw, lean, 'YXZ')
  if (
    !tilt &&
    !lean &&
    pose !== 'ride' &&
    pose !== 'swim' &&
    v < 977 &&
    Math.abs(y - base(u, v)) < 0.01
  ) {
    actor.collider = w.blocks?.length
    w.block(o.position.x, o.position.z, (pose === 'sit' ? 0.184 : 0.133) * s)
  }
  return o
}
