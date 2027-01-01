import { closeWrist } from './somaHand.js'
import { nativeBody } from './nativeBody.js'
import { berryHand, berryWrist } from './berryHand.js'
import { berryPortrait } from './berryPortrait.js'
import { casting, section } from './cast.js'
import { attach, chain, bind, assign } from './rig.js'
import { individuality } from './individuality.js'
import { act } from './acting.js'
import * as T from 'three'
import { Model, ivory, gold, brown } from './art.js'
import { X, Z, base } from './map.js'
import { portrait, skins } from './portrait.js'
import { torsoStudy } from './torso.js'
import { skinCage } from './anatomy.js'
import { rings, sweep, blend } from './sculpt.js'
import { clamp } from '../paint.js'
import { hand, foot } from './extremities.js'

export { hand }

// Isolate a local glaze from later copies of the same pose, including when
// this person was the first to supply the shared geometry.
export function sitterPigment(w, o) {
  for (const [key, model] of w.poses) if (model === o) w.poses.set(key, o.clone(false))
  const source = o.geometry
  o.geometry = source.clone()
  o.geometry.sitter = source.sitter
  return o.geometry.attributes.color
}

const bell = (x) => Math.exp(-x * x)

// In each transported cross-section, the relief runs along the bone.
// The crest of the shin and the two heads of the calf stay on opposite
// sides through a flexed knee. None of the landmarks assume a world Y.
function limb(m, rows, c, n, axis, d, girth, arm) {
  // Measure the bend in bind space. A loaded, folded limb has a shorter
  // muscle belly and a deeper inside crease than the extended partner.
  const levels = arm
    ? [0, 0, 0, 0, 0.055, 0.158, 0.332, 0.55, 0.845, 1, 0.14, 0.28, 0.58, 0.89, 1, 1]
    : [0, 0, 0.036, 0.233, 0.415, 0.71, 0.91, 1, 0.117, 0.287, 0.437, 0.69, 0.92, 1, 1, 1]
  const joint = arm ? 9 : 7
  const at = new T.Vector3().fromArray(rows[joint])
  const toward = (i) => new T.Vector3().fromArray(rows[i]).sub(at).normalize()
  const flex = clamp(0.66 * (1 + toward(joint - 3).dot(toward(joint + 3))))
  const g = sweep(m, rows, c, n, axis)
  const { position: p, color: tint } = g.attributes
  // The seated thighs rise above the hips, reversing the transported
  // front. Below the knee recover it from the two radii projected onto
  // the transverse axis. Keep the kneecap under the resting palm intact.
  const seatedLeg = !arm && m.body.pose === 'sit'
  let phase = 0
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / n)
    const [x, y, w, radius, depth] = rows[j]
    if (seatedLeg && j >= 8 && i % n === 0)
      phase = Math.atan2((x - p.getX(i)) / depth, (x - p.getX(i + n / 4)) / radius)
    const a = (2 * Math.PI * i) / n + phase
    const s = -d * Math.sin(a),
      z = Math.cos(a)
    const patch = (u, h, depth, width) => bell((j - u) / h) * bell((z - depth) / width)
    let relief, rose, shade, fade
    if (arm) {
      // A rounded cap, biceps and triceps, the flexor crease and the
      // diagonal belly of the brachioradialis down to the wrist.
      const biceps = patch(7.12 - 0.17 * flex, 1.1 - 0.19 * flex, 1, 0.57)
      const triceps = patch(6.41, 1.16, -0.89, 0.46)
      const crease = patch(9, 0.59, 1, 0.48)
      const elbow = patch(9, 0.77, -1, 0.44)
      const flexor = bell((j - 10.81) / 1.54) * bell((s - 0.46 + 0.29 * (j - 11)) / 0.45)
      relief = 0.105 * biceps + 0.084 * triceps - 0.113 * crease + 0.129 * elbow + 0.103 * flexor
      shade = 0.136 * crease + 0.056 * elbow - 0.031 * flexor
      rose = 0.127 * bell((j - 9) / 0.83) + 0.049 * bell((j - 13.5) / 0.67)
      // The two sides of the elbow do not project equally. Let the
      // ulnar side lead into the subcutaneous ridge along the forearm.
      const epicondyle = bell((j - 8.97 - 0.22 * s) / 0.65) * bell((Math.abs(s) - 0.96) / 0.29)
      const ulna = patch(11.57, 1.61, -0.8, 0.38) * bell((s + 0.53) / 0.4)
      relief +=
        (0.051 * flex - 0.013) * biceps - 0.046 * flex * crease + 0.073 * epicondyle + 0.048 * ulna
      shade += (0.053 * flex - 0.021) * crease + 0.024 * epicondyle - 0.033 * ulna
      fade = clamp((14 - j) * 0.51)
    } else {
      const quad = patch(4.42, 1.15, 0.92, 0.59)
      const inner = bell((j - 5.57) / 0.8) * bell((s + 0.77) / 0.41) * clamp(z + 1)
      const patella = patch(6.95, 0.65, 1, 0.25)
      const fold = patch(7.16, 0.57, -1, 0.55)
      const shin = patch(9.82, 1.97, 0.986, 0.106)
      // The larger medial head of the calf descends farther than the lateral head.
      const calf = patch(9.63 - 0.39 * s, 1.06, -0.77, 0.59) * bell((Math.abs(s) - 0.51) / 0.46)
      const ankle = bell((j - 11.93 - 0.22 * s) / 0.54) * bell((Math.abs(s) - 1) / 0.21)
      relief =
        0.062 * quad +
        0.115 * inner +
        0.157 * patella -
        0.114 * fold +
        0.073 * shin +
        (0.108 - 0.025 * s) * calf +
        0.09 * ankle
      shade =
        0.143 * fold - 0.07 * patella + 0.096 * patch(8, 0.68, 0.96, 0.45) - 0.034 * shin + 0.057 * ankle
      rose = 0.114 * bell((j - 7) / 0.82) + 0.096 * bell((j - 12.67) / 0.55)
      const tendon = patch(5.18, 1.16, -0.74, 0.36) * bell((Math.abs(s) - 0.64) / 0.34)
      const socket = patch(6.84, 0.82, 0.64, 0.23) * bell((Math.abs(s) - 0.77) / 0.33)
      // The deep stoop already has a custom inner arc (below). Avoid
      // displacing its compressed rows twice, but keep the pigment.
      if (m.body.pose !== 'bend')
        relief += (0.048 + 0.026 * flex) * tendon - 0.044 * socket + (0.038 * flex - 0.019) * patella
      shade += 0.074 * socket - 0.038 * tendon + (0.059 * flex - 0.033) * fold
      fade = clamp((13 - j) * 0.43)
    }
    const part = (arm ? 0 : 2) + Number(j > joint)
    // Preserve the rider's contact along the inside of the thigh. Blend
    // back into the sampled cross-section before the patella.
    // Preserve the shared collar and deltoid rings across the axilla.
    const seat = arm
      ? T.MathUtils.smoothstep(j, 5, 7) *
        (m.body.pose === 'sit' ? T.MathUtils.smoothstep(Math.abs(j - joint), 1, 2) : 1)
      : m.body.pose === 'ride'
        ? T.MathUtils.smoothstep(j, 4, 7)
        : 1
    // In a deep kneel the ridge of the shin rests against the fruit.
    // Keep the ankle seam under the claws on the raised foot.
    const contact = !arm && m.body.pose === 'kneel' ? T.MathUtils.smoothstep(j, 6, 8) : 0
    const ankle = arm ? 0 : T.MathUtils.smoothstep(j, 9, 11)
    const shape = T.MathUtils.lerp(section(m.form, part, levels[j], a * d), 1, Math.max(contact, ankle))
    const gain = 1 + (shape - 1) * seat + (girth - 1) * fade + relief
    p.setXYZ(i, x + (p.getX(i) - x) * gain, y + (p.getY(i) - y) * gain, w + (p.getZ(i) - w) * gain)
    if (m.body.pose !== 'guard')
      tint.setXYZ(
        i,
        tint.getX(i) * (1 - shade),
        tint.getY(i) * (1 - shade - 0.61 * rose),
        tint.getZ(i) * (1 - shade - rose)
      )
  }
  // On a straight leg the adductors flatten against the opposite thigh.
  // Keep the two inner walls apart before blending them into the shared
  // seam. Follow the lateral shift of the weight-bearing pelvis.
  if (!arm && !['sit', 'ride', 'bend', 'guard'].includes(m.body.pose)) {
    for (let j = 3; j <= 5; j++) {
      const middle = m.body.hips * [0.8835, 0.7925, 0.645][j - 3]
      for (let i = j * n; i < (j + 1) * n; i++) {
        const u = (p.getX(i) - middle) * d
        if (u < 0.05) p.setX(i, middle + d * (0.05 - 0.034 * Math.tanh((0.05 - u) / 0.034)))
      }
    }
  }
  if (!arm && m.body.pose === 'bend') {
    // In the loaded leg the thigh and calf turn through nearly 80°.
    // Space the three inside rows along the short arc between the
    // hamstrings and calf. Leave the longer arc over the patella alone.
    for (let i = 0; i < n; i++) {
      const back = -Math.cos((2 * Math.PI * i) / n)
      const mask = T.MathUtils.smoothstep(back, 0.03, 0.74)
      if (!mask) continue
      const upper = 5 * n + i,
        lower = 9 * n + i
      const tendon = bell((back - 0.68) / 0.2)
      for (let j = 6; j <= 8; j++) {
        const v = j * n + i
        const t = (j - 5) * 0.25
        const y = T.MathUtils.lerp(p.getY(upper), p.getY(lower), t)
        p.setY(v, T.MathUtils.lerp(p.getY(v), y, mask))
        p.setZ(v, p.getZ(v) - mask * (0.006 * tendon + (j === 7 ? 0.002 : 0.005)))
        // Two lighter tendons flank a narrow warm half-tone in the hollow.
        const tone = mask * (0.066 * tendon - (j === 7 ? 0.052 : 0.012) * back)
        tint.setXYZ(v, tint.getX(v) * (1 + tone), tint.getY(v) * (1 + tone), tint.getZ(v) * (1 + tone))
      }
    }
  }
}

function leg(m, c, hip, knee, ankle, kneel, d, guard, build) {
  const [x, y, z] = knee
  const row = (a, b, t, r, w, dx = 0, dz = 0) => {
    const p = blend(a, b, t)
    return [p[0] + dx, p[1], p[2] + dz, r, w]
  }
  limb(
    m,
    [
      row(hip, knee, -0.22, 0.026, 0.043),
      row(hip, knee, -0.13, 0.077, 0.084),
      row(hip, knee, 0.036, 0.099, 0.113),
      row(hip, knee, 0.233, 0.101, 0.112, m.body.pose === 'bend' ? 0.012 * d : 0),
      row(hip, knee, 0.415, 0.096, 0.103, (m.body.pose === 'bend' ? 0.016 : 0.008) * d, 0.011),
      row(hip, knee, 0.71, 0.069, 0.074, -0.004 * d, 0.012),
      row(hip, knee, 0.91, 0.062, 0.068),
      [x, y, z, 0.061, 0.067],
      row(knee, ankle, 0.117, 0.051, 0.061),
      row(knee, ankle, 0.287, 0.061, 0.064, 0.008 * d, -0.019),
      row(knee, ankle, 0.437, 0.058, 0.057, 0.009 * d, -0.015),
      row(knee, ankle, 0.69, 0.048, 0.049, 0, -0.007),
      row(knee, ankle, 0.92, 0.029, 0.035),
      [...ankle, 0.035, 0.038],
      row(knee, ankle, 1.103, 0.028, 0.029),
      row(knee, ankle, 1.16, 0.006, 0.008),
    ],
    c,
    16,
    [0.06 * d, 0, 1],
    d,
    build[3],
    false
  )
  foot(m, ankle, kneel, d, c, guard || m.form.hero)
}

function arm(m, shoulder, elbow, wrist, hide, c, d, bent, build, pose) {
  const t = (v, r, w = r) => [...blend(shoulder, elbow, v), r, w],
    f = (v, r, w = r) => [...blend(elbow, wrist, v), r, w]
  limb(
    m,
    [
      t(-0.202, 0.016),
      t(-0.178, 0.038),
      t(-0.119, 0.057),
      t(-0.055, 0.067),
      t(0.055, 0.071),
      t(0.158, 0.068, 0.071),
      t(0.332, 0.057, 0.061),
      t(0.55, 0.051, 0.054),
      t(0.845, 0.041, 0.043),
      t(0.99, 0.045),
      f(0.14, 0.046, 0.048),
      f(0.28, 0.047, 0.05),
      f(0.58, 0.036, 0.038),
      f(0.89, 0.024, 0.026),
      f(1, 0.024, 0.021),
      // The planted palm turns away from the forearm at the wrist.
      // End the forearm inside the carpus, clear of the exposed heel.
      wrist[1] < 0.095 ? f(1.013, 0.011) : f(1.03, 0.017),
    ],
    hide,
    20,
    [0.15 * d, 0, 1],
    d,
    build[2],
    true
  )
  if (m.berry && d > 0) {
    berryHand(m, wrist, c)
    return
  }
  const open = pose === 'open' || pose === 'reach' || pose === 'swim'
  hand(
    m,
    elbow,
    wrist,
    d,
    c,
    bent,
    bent ? 0.2 : open ? 1.54 : 0.75,
    open ? 0.56 : pose === 'kneel' ? 0.23 : pose === 'sit' && d < 0 ? 1.48 : -0.07,
    pose === 'point' && d < 0
  )
}
function sculpt(m, pose, k, feminine) {
  const c = m.berry ? 0xf3edd9 : skins[k],
    balance = pose === 'balance',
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
  const theta =
    { balance: -0.126, bend: 0.858, ride: 0.27, kneel: 0.2, sit: -0.204, swim: 0.33 }[pose] ?? 0.032
  const turn = k % 2 ? 1 : -1,
    hips = ride || kneel || sit || stoop || lift ? 0 : 0.036 * turn
  const yaw = reach ? -0.251 : sit ? 0.221 : ride ? 0.081 : turn * 0.131
  const dip = m.berry ? 0.113 : reach ? 0.118 : lift ? 0.028 : ride ? -0.035 : turn * -0.073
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
  m.body = {
    family: m.form.family,
    hero: m.form.hero,
    pose,
    hips,
    pelvis,
    theta,
    yaw,
    dip,
    feminine,
    arms: [],
    legs: [],
  }
  const limbs = []
  const slim = feminine
  // Shoulder width, pelvis, arm, leg and chest depth.
  const build = balance
    ? [0.956, 0.91, 0.851, 0.889, 0.94]
    : [
        [0.91, 1.02, 0.89, 0.96, 0.91],
        [1.053, 0.949, 0.998, 0.947, 1.074],
        [0.96, 1.055, 0.928, 1.026, 0.939],
        [1.088, 0.965, 1.107, 1.018, 1.096],
        [1.026, 1.043, 1.047, 1.01, 1.022],
        [0.954, 0.944, 0.891, 0.912, 0.979],
      ][k]
  if (ride && !feminine && (k === 0 || k === 2)) {
    // Narrow waists under a flat, longer ribcage. Retain the same
    // saddle, thigh profile and palm contacts on each mount.
    build[0] = k === 0 ? 1.019 : 1.042
    build[1] = k === 0 ? 0.961 : 0.981
    build[2] = k === 0 ? 0.951 : 0.982
    build[4] = k === 0 ? 0.987 : 1.019
  }
  if (feminine && (k === 1 || k === 3)) {
    build[0] = 0.946
    build[1] = 1.046
    build[2] = 0.942
    build[4] = 0.974
  }
  const study = guard ? null : torsoStudy(m.body, k, m.world.cpu, true)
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
      const waist = bell((h - 0.252) / 0.102)
      const shoulder = bell((h - 0.476) / 0.146)
      const breadth = 1 + (build[0] - 1) * shoulder + (build[1] - 1) * bell(h / 0.158)
      const depth = 1 + (build[4] - 1) * bell((h - 0.32) / 0.211)
      const hollow = 0.006 * waist * bell((t - 0.77) / 0.22)
      // The nacre bears directly on the shoulder blades. Their rise
      // is fitted under the moving valve in musselBearer. Preserve that
      // contact patch before skinCage joins it to the new rib surface.
      const load = m.bearer
        ? T.MathUtils.smoothstep(h, 0.11, 0.24) * T.MathUtils.smoothstep(-f, 0.04, 0.39)
        : 0
      const support = ride ? 1 - T.MathUtils.smoothstep(h, 0.08, 0.19) : load
      const axilla = T.MathUtils.smoothstep(h, 0.29, 0.415) * T.MathUtils.smoothstep(t, 0.44, 0.83)
      const radius = T.MathUtils.lerp(section(m.form, 4, h / 0.56, a), 1, Math.max(axilla, support))
      return point(
        radius * (r * breadth - hollow) * v,
        h,
        radius * depth * z + f * (f > 0 ? chest : back)
      )
    },
    suit
  )
  const columns = trunk.attributes.position.count / course.length
  if (stoop || ride) {
    // The rows crowd together along the clavicle. Bind by physical
    // height so the ribs turn with the shoulders, clear of the chin.
    const joints = new T.BufferAttribute(new Uint8Array(course.length * columns * 3), 3)
    for (let row = 0; row < course.length; row++) {
      const h = course[row][0]
      const neck = h >= 0.546
      const weight = neck
        ? T.MathUtils.smoothstep(h, 0.546, 0.731)
        : T.MathUtils.smoothstep(h, 0.061, 0.346)
      for (let i = 0; i < columns; i++)
        joints.setXYZ(row * columns + i, neck ? 2 : 1, neck ? 3 : 2, Math.round(255 * weight))
    }
    trunk.setAttribute('joints', joints)
  } else chain(trunk, columns, [1, 2, 3], [0.21, 0.816, 1.105])
  const head = point(0, 0.747, 0.037)
  const saddle = [
    [0, -0.002, 0.122],
    [0, -0.068, 0.093],
    [0, -0.115, 0.037],
    [0, -0.113, -0.039],
    [0, -0.055, -0.116],
    [0, -0.002, -0.143],
  ].map(([x, h, z]) => point(x, h, z))
  const pitch =
    { balance: -0.21, bend: 0.613, lift: -0.432, reach: -0.29, kneel: -0.137, ride: 0.118, sit: 0.221 }[
      pose
    ] ?? turn * 0.09
  const cropped = ride && !feminine && (k === 0 || k === 2)
  const portraitStart = m.shapes.length
  portrait(
    m,
    head,
    k,
    m.berry
      ? [0.064, 0.235, -0.408]
      : [
          pitch,
          balance
            ? -0.12
            : yaw +
              (reach ? 0.498 : sit ? -0.583 : ride ? 0.08 : guard ? -0.12 : turn * (0.181 + k * 0.051)),
          dip + 0.04 * turn,
        ],
    {
      guard,
      ...(m.berry ? { size: 0.124, skin: c, wig: 0xd2c299 } : {}),
      sitter: true,
      // The helmet and cropped cuts are unique to a single pose.
      // The pose cache already covers all repeats of those figures.
      templates: guard || cropped || m.berry ? undefined : m.world.portraitTemplates,
      length: m.berry
        ? 1.075
        : cropped
          ? k === 0
            ? 0.82
            : 0.66
          : feminine && (k === 1 || k === 3)
            ? 1.74
            : undefined,
    }
  )
  if (m.berry) berryPortrait(m, portraitStart)
  for (const d of [-1, 1]) {
    const hip = [d * 0.092 + hips, pelvis, 0],
      a = d * 0.095
    const knee = balance
      ? [d * 0.074, 0.456, 0.047 + d * 0.122]
      : ride
        ? [d * 0.427, -0.158, 0.315]
        : sit
          ? [a * 1.57, d > 0 ? 0.294 : 0.472, 0.412]
          : kneel
            ? [a * 1.37, 0.082, 0.128]
            : stoop
              ? [a * 1.43, 0.399, 0.23]
              : [a * 1.27 + hips * 0.5, 0.474, 0.042 + d * 0.11 * turn]
    const ankle = balance
      ? [d * 0.025, 0.081, d * 0.237]
      : ride
        ? [d * 0.512, -0.538, 0.055]
        : sit
          ? [a * 2, 0.078, d > 0 ? 0.773 : 0.573]
          : kneel
            ? [a * 1.64, 0.09, -0.309]
            : [a * 1.26, 0.081, d * 0.149 * turn]
    const legRoot = m.shapes.length
    leg(m, suit, hip, knee, ankle, kneel, d, guard, build)
    const thigh = d < 0 ? 19 : 22
    chain(m.shapes[legRoot], 16, [thigh, thigh + 1, thigh + 2], [0.367, 0.556, 0.985])
    assign(m, legRoot + 1, thigh + 2)
    m.body.legs.push({ hip, knee, ankle, thigh, d })
    limbs.push({
      g: m.shapes[legRoot],
      foot: m.shapes[legRoot + 1],
      kneel,
      n: 16,
      // The proximal ring of the raised thigh lies inside the abdomen.
      // Connect the seat to the next one, clear of the iliac crest.
      cut: sit ? 4 : 3,
      side: d,
      curve: saddle,
    })
    const shoulder = point(d * 0.166 * build[0], 0.491, 0),
      [x, y, z] = shoulder
    let elbow = [x + d * 0.064, y - 0.303, z - 0.039 - d * turn * 0.054],
      wrist = [x + d * 0.039, y - 0.581, z + 0.086 - d * turn * 0.071]
    if (balance) {
      // Atlas 21. The near arm folds under the straight one. Leave
      // space between the wrists in depth despite their overlap in profile.
      elbow = d < 0 ? [-0.196, y - 0.293, z + 0.092] : [0.194, y - 0.097, z + 0.287]
      wrist = d < 0 ? [-0.133, y - 0.114, z + 0.291] : [0.11, y - 0.099, z + 0.557]
    } else if (lift || (reach && d > 0)) {
      elbow = [x + d * 0.132, y + 0.276, z + 0.107]
      wrist = [x + d * 0.021, y + 0.542, z + 0.131]
    } else if (ride) {
      elbow = [d * 0.258, y - 0.258, z + 0.139]
      wrist = [d * 0.119, y - 0.193 + d * 0.034, z + 0.39]
    } else if (m.berry) {
      elbow = d < 0 ? [-0.323, 0.367, 0.038] : [0.359, 0.44, 0.071]
      wrist = d < 0 ? [-0.383, 0.057, 0.129] : berryWrist(m)
    } else if (sit) {
      elbow = d > 0 ? [0.298, 0.392, -0.217] : [-0.354, 0.547, 0.151]
      wrist = d > 0 ? [0.332, 0.058, -0.236] : [-0.227, 0.567, 0.381]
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
    // When the pelvis shifts under the bearing leg, the relaxed arm
    // hangs outside that hip. Carry the hand and all its props with it.
    if (!m.berry && (pose === 'stand' || (guard && d < 0))) {
      const move = Math.max(0, 0.226 + d * (hips - wrist[0]))
      elbow[0] += 0.58 * d * move
      wrist[0] += d * move
    }
    const root = m.shapes.length
    arm(m, shoulder, elbow, wrist, suit, c, d, guard || ride, build, pose)
    const id = d < 0 ? 13 : 16
    const hand = id + 2,
      finger = d < 0 ? 25 : 26
    // The elbow is at row 9 and the wrist at 14. They have distinct
    // flexion zones. Rotating the forearm from the middle of the biceps
    // puts a second bend in a straightened arm, especially in profile.
    const armSkin = m.shapes[root]
    const weights = new T.BufferAttribute(new Uint8Array(armSkin.attributes.position.count * 3), 3)
    for (let v = 0; v < weights.count; v++) {
      const ring = Math.floor(v / 20)
      if (ring <= 11) weights.setXYZ(v, id, id + 1, 255 * T.MathUtils.smoothstep(ring, 7.54, 10.46))
      else weights.setXYZ(v, id + 1, hand, 255 * T.MathUtils.smoothstep(ring, 12.76, 15))
    }
    armSkin.setAttribute('joints', weights)
    const knuckle = new T.Vector3(...wrist).lerp(new T.Vector3(...elbow), -0.276)
    for (const g of m.shapes.slice(root + 1))
      bind(g, hand, finger, (x, y, z) =>
        T.MathUtils.smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.085, 0.147)
      )
    m.body.arms.push({
      shoulder,
      elbow,
      wrist,
      knuckle: d > 0 && m.berry ? m.body.berryKnuckle : knuckle.toArray(),
      id,
      finger,
      d,
    })
    // The first open ring passes diagonally over the deltoid. Roll the
    // outside up to meet the acromion, leaving room for the armpit.
    const surface = m.shapes[root].attributes.position
    for (let i = 100; i < 120; i++) {
      const outer = clamp(0.47 + 6 * d * (surface.getX(i) - x))
      const direction = elbow[1] > y ? -1 : 1
      const fall = 0.057 * outer - 0.03
      surface.setXYZ(
        i,
        surface.getX(i) + 0.009 * d,
        surface.getY(i) + direction * fall,
        surface.getZ(i) - 0.37 * fall
      )
    }
    limbs.push({ g: m.shapes[root], n: 20, cut: 5, port: d < 0 ? 0 : 1 })
  }
  const deltoids = m.body.arms.map(({ shoulder, elbow, d }) => {
    const axis = new T.Vector3(...elbow).sub(new T.Vector3(...shoulder)).normalize()
    return { shoulder, axis, d }
  })
  for (const part of limbs) part.binding = {}
  const torso = skinCage(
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
      for (const { shoulder, axis, d } of deltoids) {
        if (p.x * d < 0.085) continue
        const dx = p.x - shoulder[0],
          dy = p.y - shoulder[1],
          dz = p.z - shoulder[2]
        // An outstretched arm can project the flank or even a raised
        // knee onto the deltoid. Restrict the relief to the socket.
        const distance = dx * dx + dy * dy + dz * dz
        if (distance >= 0.22 ** 2) continue
        const fade = 1 - T.MathUtils.smoothstep(distance, 0.15 ** 2, 0.22 ** 2)
        const along = dx * axis.x + dy * axis.y + dz * axis.z
        const across = dz - along * axis.z
        const cap =
          fade * bell((along - 0.026) / 0.084) * bell(across / 0.097) * clamp(0.26 + d * dx * 10)
        const groove =
          fade * bell((along - 0.135) / 0.041) * bell((across - 0.016) / 0.032) * clamp(d * dx * 17)
        p.x += d * (0.006 * cap - 0.004 * groove)
        p.z += across * cap * 0.105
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
      // Keep the linea alba, the curved costal margin and the iliac
      // plane shallow. Use a cool glaze for the hollows and warm reflected
      // light at the crest, on both sides of the rotating trunk.
      if (a > 0.032 && a < 0.396 && side < 0.211 && forward > 0.025 && bones[0][0] <= 2) {
        const lap = sit ? 1 - T.MathUtils.smoothstep(front, 0.128, 0.164) : 1
        const fade = lap * clamp(16 * (forward - 0.025)) * clamp(30 * (0.211 - side))
        const mid = a - 0.163
        const navel = bell(mid / 0.013) * bell(side / 0.012)
        const belly = bell((a - 0.137) / 0.087) * bell((side - 0.046) / 0.087)
        const centre = bell(side / 0.017) * bell((a - 0.248) / 0.105)
        const arch = bell((a - 0.323 + 0.47 * side) / 0.023) * bell((side - 0.078) / 0.07)
        const flank = bell((side - 0.145 + 0.39 * (a - 0.117)) / 0.026) * bell((a - 0.125) / 0.063)
        const depth =
          fade * (0.008 * belly - 0.004 * centre - 0.005 * navel + 0.005 * arch + 0.006 * flank)
        p.z += depth * Math.cos(theta)
        p.y -= depth * Math.sin(theta)
        const glaze =
          fade * (0.059 * centre + 0.161 * navel - 0.034 * arch + 0.076 * flank - 0.023 * belly)
        col.multiplyScalar(1 - glaze)
        col.y *= 1 - 0.037 * flank
        col.z *= 1 - 0.046 * flank + 0.019 * centre
      }
      const blush = bones.some(([j]) => j === 19 || j === 20 || j === 22 || j === 23)
        ? 0.078 * bell((p.y - pelvis) / 0.109)
        : 0
      col.multiplyScalar(1 - shade + (front > 0 ? 0.041 : 0.023) * chest)
      col.y *= 1 - blush * 0.73
      col.z *= 1 - blush
      study.model(p, col, bones)
    },
    study && (stoop ? study.sharpen : [study.sharpen, study.crease])
  )
  const skin = nativeBody(torso, m.body, m.form, limbs, m.world.portraitSource)
  m.shapes[0] = skin
  study?.finish(skin)
  for (const g of m.shapes) {
    const palm = g.userData.nativeHand
    if (palm?.lengths && m.body.nativeSkin?.wrists)
      closeWrist(g, skin, m.body.nativeSkin.wrists[Number(palm.side < 0)])
  }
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
  lean = 0,
  feminine = k === 0 || k === 2,
  additional = false,
  actorKey
) {
  const cache = (w.poses ??= new Map()),
    form = casting({ u, v }, feminine),
    berry = u === 1020 && v === 950 && pose === 'sit',
    bearer = u === 716 && v === 746 && pose === 'bend',
    key = bearer
      ? 'mussel'
      : berry
        ? 'strawberry'
        : (form.hero ? 'hero/' : '') + pose + k + (feminine ? 'f' : 'm')
  let o
  if (cache.has(key)) {
    o = cache.get(key).clone(false)
    o.name = 'Фигура · ' + pose
    w.scene.add(o)
  } else {
    const m = new Model(w, u, v, 'Фигура · ' + pose)
    m.bearer = bearer
    m.berry = berry
    m.form = form
    sculpt(m, pose, k, feminine)
    assign(m, 0, 0)
    o = m.place()
    o.geometry.sitter = { ...m.body, face: m.faces[0] }
    o.material = w.flesh
    // A portrait may replace its own geometry and joint frames. Cache an
    // independent mesh before the first rider is fitted to the animal.
    cache.set(key, pose === 'ride' || form.hero ? o.clone(false) : o)
  }
  const actor = attach(w, o, act, { body: o.geometry.sitter, pose, u, v, k, additional, key: actorKey })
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
