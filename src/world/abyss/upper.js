import { supporting } from '../cast.js'
import { deferSpan } from '../nativeSpan.js'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { expression } from '../acting.js'
import { period } from '../cycle.js'
import { foot } from '../extremities.js'
import { sitter } from '../sitter.js'
import { assign, bind, chain, pivot, pulse } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'

const bell = (u) => Math.exp(-u * u)
const { smoothstep } = MathUtils
const neck = [0.286, 6.005, 0.367]
const waist = [0.108, 6.432, -0.126]

// The membrane translates the value of the underpainting into blue.
// Carry the same broken strokes across joints in the resting pose.
const wash = (x, y, z) => 0.044 * fb(17 * x - 5 * z, 6 * y + 9 * z)
const umber = color(0x906752)
const ivory = color(0xffedce)
const madder = color(0xba7d68)
const ochre = color(0xc89b72)

function sectionRows(rows, slices) {
  return rows.flatMap((row, i) => {
    const prev = rows[i - 1] ?? row,
      next = rows[i + 1] ?? row
    return Array.from({ length: slices }, (_, j) => {
      const t = j / slices
      return row.map((v, k) => v + 0.5 * ((prev[k] - v) * (1 - t) ** 2 + (next[k] - v) * t ** 2))
    })
  })
}

// Each transverse section turns with the bend from the ribs to the nape.
// The exposed surface on the lit side is the back of the reaching shoulder.
function torso(m, skin) {
  const pelvis = [
    [0.044, 7.119, -0.215, 0.002, 0.002, 0.1],
    [0.044, 7.079, -0.218, 0.192, 0.119, 0.1],
    [0.044, 7.016, -0.22, 0.313, 0.189, 0.11],
    [0.05, 6.923, -0.229, 0.337, 0.217, 0.125],
    [0.056, 6.823, -0.224, 0.294, 0.192, 0.15],
  ]
  const rows = [
    ...pelvis,
    [0.064, 6.735, -0.208, 0.243, 0.169, 0.21],
    [0.064, 6.704, -0.208, 0.211, 0.154, 0.21],
    [0.078, 6.611, -0.184, 0.287, 0.218, 0.31],
    [0.108, 6.432, -0.126, 0.314, 0.242, 0.42],
    [0.152, 6.296, -0.059, 0.332, 0.229, 0.54],
    [0.19, 6.187, 0.011, 0.369, 0.215, 0.61],
    [0.218, 6.113, 0.063, 0.396, 0.201, 0.68],
    [0.247, 6.052, 0.113, 0.381, 0.184, 0.76],
    [0.27, 6.005, 0.177, 0.284, 0.159, 0.88],
    [0.285, 5.971, 0.24, 0.161, 0.127, 1.03],
    [0.294, 5.93, 0.336, 0.111, 0.117, 1.16],
    [0.29, 5.908, 0.474, 0.096, 0.097, 1.33],
  ]
  const slices = m.world?.cpu ? 3 : 4
  const sections = sectionRows(rows, slices)
  const dyes = []
  const g = rings(
    m,
    sections.length,
    m.world?.cpu ? 36 : 56,
    (i, angle) => {
      const [x, y, z, w, d, tilt] = sections[i]
      const u = Math.sin(angle),
        v = Math.cos(angle),
        s = i / slices - pelvis.length
      const q = Math.abs(u)
      let relief, light, shadow
      if (v > 0) {
        const spine = bell(u / 0.123) * bell((s - 5.1) / 3.2)
        const lumbar = bell((q - 0.23) / 0.164) * bell((s - 3.68) / 1.53)
        const shoulder = s - 0.34 * u
        const blade = bell((q - 0.49 + 0.071 * (s - 6)) / 0.282) * bell((shoulder - 5.9) / 1.67)
        const ridge = bell((shoulder - 6.04 - q) / 0.51) * bell((q - 0.53) / 0.28)
        const tendon = bell((q - 0.36) / 0.18) * bell((s - 9.1) / 1.27)
        const sacrum = bell(u / 0.165) * bell((s + 0.98) / 1.36)
        const seat = bell((q - 0.42) / 0.24) * bell((s + 2.02 + 0.27 * u) / 1.19)
        const cleft = bell(u / 0.108) * pulse(s, -4.54, -3.37, -1.98, -0.54)
        const fold = bell((s + 3.017 - 0.42 * q + 0.31 * u) / 0.37) * bell((q - 0.47) / 0.297)
        const dimples = bell((s + 1.02 + 0.23 * u) / 0.409) * bell((q - 0.27) / 0.131)
        relief =
          0.029 * seat -
          0.011 * fold -
          0.009 * dimples +
          0.028 * blade +
          0.009 * ridge +
          0.011 * lumbar +
          0.012 * tendon -
          0.015 * spine -
          0.026 * cleft
        light = 0.33 * blade + 0.29 * ridge + 0.18 * lumbar + 0.19 * tendon + 0.17 * sacrum
        shadow = 0.23 * spine + 0.28 * cleft + 0.174 * fold + 0.106 * dimples
        light += 0.151 * seat
      } else {
        // The underside is hidden by the bend. Keep the ribs shallow
        // where the chest folds towards the suspended waist.
        const rib = bell((s - 4.74 + 1.92 * q) / 0.54) * bell((q - 0.48) / 0.34)
        const chest = bell((s - 5.91 - 0.36 * u) / 1.19) * bell((q - 0.425) / 0.325)
        const sternum = bell(u / 0.133) * bell((s - 6.23) / 1.76)
        const collar = bell((s - 7.84 + 0.94 * q) / 0.46) * bell((q - 0.41) / 0.36)
        const inguinal = bell((s + 1.58 - 0.88 * q) / 0.49) * bell((q - 0.54) / 0.28)
        const arch = bell((s - 4.943 - 0.77 * q - 0.3 * u) / 0.31) * bell((q - 0.443) / 0.289)
        const socket = bell((s - 6.52 - 0.3 * u) / 0.637) * bell((q - 0.782) / 0.12)
        const belly = bell(u / 0.52) * bell((s - 0.34) / 1.37)
        relief =
          0.01 * rib +
          0.03 * chest -
          0.011 * sternum +
          0.013 * collar +
          0.022 * belly -
          0.017 * inguinal -
          0.008 * arch -
          0.011 * socket
        light = 0.16 * rib + 0.25 * chest + 0.36 * collar
        shadow = 0.31 * sternum + 0.122 * arch + 0.136 * socket + 0.2 * inguinal
      }
      const depth = v * (d + relief)
      const px = x - w * u,
        py = y + depth * Math.sin(tilt) + 0.12 * w * u,
        pz = z + depth * Math.cos(tilt)
      const shade = 0.99 - 0.22 * bell((s - 9) / 1.22) - 0.18 * bell((s - 1.25) / 1.45)
      dyes.push(
        color(skin)
          .lerp(ochre, 0.12 * smoothstep(u, 0.03, 0.95))
          .lerp(umber, Math.abs(v) * shadow)
          .lerp(ivory, Math.abs(v) * light)
          .multiplyScalar(shade + wash(px, py, pz))
      )
      return [px, py, pz]
    },
    (_x, _y, _z, i) => dyes[i]
  )
  deferSpan(g,supporting(),4,m.world?.cpu?36:56)
  bind(g, 0, 2, (_x, y, z) => smoothstep(z - y, -6.72, -6.12))
  return g
}

// The seat hides the hips and legs in the painted pose. Continue the turn
// of the lumbar spine into the pelvis and keep one knee ahead of the other.
function foldedLeg(m, body, skin, d, slot) {
  const hip = [0.042 + 0.171 * d, 6.94 + 0.029 * d, -0.218]
  const knee = [0.025 + 0.199 * d, 7.79 - 0.076 * d, -0.277 + 0.032 * d]
  const ankle = [0.008 + 0.172 * d, 8.553 - 0.053 * d, 0.044 + 0.029 * d]
  const span = (a, b, t, width, depth, offset = 0) => [
    MathUtils.lerp(a[0], b[0], t) + offset * d,
    MathUtils.lerp(a[1], b[1], t),
    MathUtils.lerp(a[2], b[2], t),
    width,
    depth,
  ]
  const rows = [
    span(hip, knee, -0.139, 0.088, 0.106),
    span(hip, knee, -0.053, 0.144, 0.162),
    span(hip, knee, 0.073, 0.174, 0.188),
    span(hip, knee, 0.226, 0.183, 0.181, 0.008),
    span(hip, knee, 0.437, 0.165, 0.169, 0.014),
    span(hip, knee, 0.695, 0.143, 0.138, 0.017),
    span(hip, knee, 0.892, 0.116, 0.112),
    [...knee, 0.115, 0.104],
    span(knee, ankle, 0.126, 0.098, 0.096),
    span(knee, ankle, 0.283, 0.109, 0.124, 0.014),
    span(knee, ankle, 0.441, 0.104, 0.12, 0.008),
    span(knee, ankle, 0.637, 0.085, 0.091),
    span(knee, ankle, 0.817, 0.065, 0.074),
    span(knee, ankle, 0.937, 0.063, 0.061),
    [...ankle, 0.059, 0.058],
    span(knee, ankle, 1.056, 0.046, 0.041),
  ]
  const steps = m.world?.cpu ? 2 : 3
  const sides = m.world?.cpu ? 16 : 28
  const g = sweep(
    m,
    sectionRows(rows, steps),
    (x, y, z, i) => {
      const a = (2 * Math.PI * (i % sides)) / sides
      const back = Math.cos(a)
      const outer = Math.sin(a) * d
      const patella = bell((y - knee[1]) / 0.085)
      const ankleBone = bell((y - ankle[1] + outer * 0.021) / 0.045)
      const light = 0.21 * smoothstep(back, -0.42, 0.9) + 0.17 * patella * Math.max(0, -back)
      const shade = 0.17 * smoothstep(-outer, 0.09, 1) + 0.13 * patella * Math.max(0, back)
      return color(skin)
        .lerp(madder, 0.22 * patella + 0.27 * ankleBone)
        .lerp(umber, shade)
        .lerp(ivory, light)
        .multiplyScalar(1 + wash(x, y, z))
    },
    sides
  )
  const { normal, position } = g.attributes
  const p = new Vector3()
  const n = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    n.fromBufferAttribute(normal, i)
    const y = p.y - knee[1]
    const front = Math.max(0, -n.z)
    const back = Math.max(0, n.z)
    const cap = bell(y / 0.061) * front ** 2
    const hollow = bell((y - 0.042) / 0.068) * back ** 2
    const calf = bell((y - 0.26 + 0.038 * d * n.x) / 0.13) * back
    const shin = bell((y - 0.31) / 0.213) * front ** 5
    const ankleBone = bell((p.y - ankle[1] - 0.025 * d * n.x) / 0.05) * n.x ** 4
    p.addScaledVector(n, 0.018 * cap - 0.013 * hollow + 0.017 * calf + 0.009 * shin + 0.013 * ankleBone)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  g.computeVertexNormals()
  deferSpan(g,supporting(),2,sides,0,undefined,7*steps)
  join(body, hip, [0.221, 0.244, 0.24], 0.59)
  join(g, hip, [0.221, 0.244, 0.24])
  chain(
    g,
    sides,
    [0, slot, slot, slot + 1, slot + 1, slot + 2, slot + 2],
    [0, 0.2, 0.39, 0.51, 0.856, 0.953, 1]
  )

  const start = m.shapes.length
  foot(m, [0, 0, 0], false, d, skin, false)
  for (const part of m.shapes.slice(start)) {
    part
      .scale(1.57, 1.57, 1.57)
      .rotateX(-2.16 + 0.13 * d)
      .rotateY(0.12 * d)
      .translate(...ankle)
  }
  join(g, ankle, [0.107, 0.12, 0.126], 0.72)
  join(m.shapes[start], ankle, [0.107, 0.12, 0.126], 0.72)
  assign(m, start, slot + 2)
  return { hip, knee, ankle, slot }
}

// Keep the original reach and wrist positions. Fold the pads towards the
// palm around the knuckles, leaving the thumb free to oppose the fingers.
function reachingArm(m, arm, back, a, b, c, d, size, slot) {
  const start = m.shapes.length
  arm(m, a, b, c, d, size)
  const [g, ...hand] = m.shapes.slice(start)
  const { position: p, color: tint, normal } = g.attributes
  const forearm = new Vector3(...c).sub(new Vector3(...b)).normalize()
  const upperArm = new Vector3(...b).sub(new Vector3(...a)).normalize()
  const bisector = upperArm.clone().add(forearm).normalize()
  const inward = forearm.clone().sub(upperArm).normalize()
  const handFrame = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), forearm)
  const curlAxis = new Vector3(0, -1, 0)
    .cross(new Vector3(-d, 0, 0.18))
    .normalize()
    .applyQuaternion(handFrame)
  const n = new Vector3()
  const point = new Vector3()
  const dye = color(0)
  const along = (x, y, z) => point.set(x - c[0], y - c[1], z - c[2]).dot(forearm)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r = point.set(x - b[0], y - b[1], z - b[2]).dot(bisector)
    const bend = n.fromBufferAttribute(normal, i).dot(inward)
    const flexor = bell((r + 0.294) / 0.157) * smoothstep(bend, -0.32, 0.84)
    const extensor = bell((r - 0.166) / 0.124) * smoothstep(-bend, -0.56, 0.76)
    const tendon = bell((along(x, y, z) + 0.114) / 0.101) * smoothstep(-bend, 0.34, 0.87)
    const taper = pulse(Math.abs(r), 0.072, 0.16, 0.32, 0.455)
    const lift = (0.011 * flexor + 0.008 * extensor) * taper + 0.003 * tendon
    p.setXYZ(i, x + lift * n.x, y + lift * n.y, z + lift * n.z)
    const flush = bell(r / 0.147) + 0.44 * bell((along(x, y, z) + 0.065) / 0.039)
    const fold = flush * smoothstep(bend, 0, 0.76)
    const light = (d < 0 ? 1.038 : 0.947) - 0.17 * fold + 0.059 * (flexor + extensor) + wash(x, y, z)
    dye
      .fromBufferAttribute(tint, i)
      .lerp(madder, 0.17 * flush)
      .lerp(ivory, 0.13 * tendon)
      .multiplyScalar(light)
    tint.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  join(back, a, [0.225, 0.207, 0.203], 0.65)
  join(g, a, [0.225, 0.207, 0.203])
  bind(g, slot, slot + 1, (x, y, z) =>
    smoothstep(point.set(x - b[0], y - b[1], z - b[2]).dot(bisector), -0.092, 0.108)
  )
  for (const [j, part] of hand.entries()) {
    const flex = j === hand.length - 1 ? 0.34 : j === 0 ? 0.7 : 0.86 + 0.052 * j
    const { position, color: tint } = part.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const l = along(x, y, z) / size
      const flesh = bell((l - 0.114) / 0.07)
      const clay = d < 0 ? 0.035 : 0.17
      dye
        .fromBufferAttribute(tint, i)
        .lerp(madder, 0.12 * flesh)
        .lerp(umber, clay)
        .multiplyScalar(1 + wash(x, y, z))
      tint.setXYZ(i, dye.r, dye.g, dye.b)
    }
    bind(
      part,
      slot + 2,
      slot + 3,
      (x, y, z) => flex * smoothstep(along(x, y, z), size * 0.077, size * 0.122)
    )
  }
  const hinge = new Vector3(...c).addScaledVector(forearm, size * 0.085).toArray()
  return { elbow: b, wrist: c, hinge, curlAxis }
}

function likeness(m, skin) {
  const start = m.shapes.length
  sitter(
    m,
    [0.29, 5.885, 0.583],
    3,
    [0.524, -0.523, -0.33],
    {
      size: 0.243,
      skin,
      wig: 0x423123,
      length: 0.58,
    },
    { tension: 0.67, lean: -0.32, flush: 0.36 }
  )
  const face = m.faces[0]
  const head = m.shapes[start]
  const { position: p, color: tint } = head.attributes
  const v = new Vector3()
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = v
    const u = Math.abs(x)
    const front = smoothstep(z, 0.12, 0.52)
    const hollow = bell((u - 0.443) / 0.142) * bell((y + 0.406) / 0.151) * front
    const socket = bell((u - 0.282) / 0.179) * bell((y + 0.064 + 0.18 * (u - 0.28)) / 0.046) * front
    const brow = bell((u - 0.087) / 0.031) * bell((y - 0.272) / 0.109) * front
    const ridge = bell((u - 0.388) / 0.146) * bell((y + 0.16) / 0.09) * front
    const temple = bell((u - 0.561) / 0.101) * bell((y - 0.13) / 0.155)
    const jaw = bell((u - 0.378) / 0.098) * bell((y + 0.58 + 0.16 * u) / 0.119) * front
    v.x *= 1 - 0.078 * smoothstep(-y, 0.51, 0.921)
    v.z += 0.017 * ridge - 0.039 * hollow - 0.009 * brow + 0.018 * jaw - 0.011 * temple
    v.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, v.x, v.y, v.z)
    const light =
      1.047 + 0.098 * ridge - 0.172 * hollow - 0.16 * socket - 0.143 * brow + wash(v.x, v.y, v.z)
    dye
      .fromBufferAttribute(tint, i)
      .lerp(madder, 0.19 * socket + 0.16 * temple)
      .lerp(umber, 0.19 * hollow)
      .lerp(ivory, 0.19 * ridge + 0.08 * jaw)
      .multiplyScalar(light)
    tint.setXYZ(i, dye.r, dye.g, dye.b)
  }
  head.computeVertexNormals()
  face.voice = ['sigh', 9.2, 0.132, period, 1.174, 'groan']
  face.breathAt = 17.53
  face.breathPeriod = period
  return face
}

export function upper(m, { arm, skin }) {
  const back = torso(m, skin)
  const near = reachingArm(
    m,
    arm,
    back,
    [-0.021, 6.163, 0.127],
    [-0.466, 5.639, 0.592],
    [-0.174, 5.152, 0.968],
    -1,
    1.49,
    13
  )
  const shoulder = [0.502, 6.083, 0.151]
  const far = reachingArm(
    m,
    arm,
    back,
    shoulder,
    [0.733, 5.439, 0.438],
    [0.135, 5.282, 0.559],
    1,
    1.53,
    17
  )
  const face = likeness(m, skin)
  const legs = [foldedLeg(m, back, skin, -1, 21), foldedLeg(m, back, skin, 1, 24)]
  const turn = new Quaternion()
  const angle = new Euler(0, 0, 0, 'YXZ')

  function closeFingers(b, slot, hand, curl) {
    angle.setFromQuaternion(turn.setFromAxisAngle(hand.curlAxis, curl))
    pivot(b[slot], b[slot - 1], hand.hinge, angle.x, angle.y, angle.z)
  }

  function animate({ b }, { t, reach, recoil, release, slip, shiver, second = 0 }) {
    const search = pulse(t, 6.3, 6.66, 9.14, 10.62)
    // The near hand closes when the first figure slips. The second release
    // starts with a breath and puts the reaching hand below the face.
    const seize = pulse(t, 12.45, 13.82, 14.27, 16.32)
    const breath = pulse(t, 16.91, face.breathAt, 17.79, 18.75)
    const brace = second * pulse(t, 16.81, 17.77, 18.71, 19.68)
    const plunge = second * pulse(t, 19.47, 19.92, 20.21, 21.08)
    const twitch = second * Math.sin(9.28 * (t - 17.2))
    const blink = pulse(t, 6.04, 6.13, 6.19, 6.38) + pulse(t, 18.7, 18.79, 18.92, 19.18)
    pivot(
      b[2],
      b[0],
      waist,
      0.083 * recoil - 0.029 * seize + 0.085 * brace - 0.058 * plunge,
      0.025 * search + 0.024 * second,
      -0.022 * reach + 0.061 * brace,
      -0.037 * recoil,
      0,
      -0.204 * recoil + 0.042 * breath
    )
    b[13].premultiply(b[2])
    pivot(
      b[face.slot],
      b[2],
      neck,
      0.198 * reach + 0.137 * second,
      -0.116 * reach - 0.051 * breath,
      0.071 * shiver
    )
    expression(
      b,
      face,
      Math.max(blink, 0.38 * release, 0.81 * plunge),
      -0.21 + 0.42 * reach - 0.37 * search + 0.19 * second,
      -0.76 + 0.19 * reach - 0.17 * slip - 0.21 * brace,
      -0.9 + 0.53 * reach + 0.66 * breath - 0.27 * plunge,
      -0.48 - 0.21 * seize - 0.24 * second,
      0.31 + 0.25 * slip + 0.87 * breath + 0.39 * brace,
      0.15 * seize + 0.22 * second * (1 - breath),
      0.17 * brace
    )
    pivot(
      b[14],
      b[13],
      near.elbow,
      0.083 * reach + 0.19 * recoil - 0.12 * brace,
      0.06 * second,
      0.029 * shiver
    )
    pivot(
      b[15],
      b[14],
      near.wrist,
      0.21 * reach + 0.26 * recoil + 0.21 * plunge,
      -0.13 * seize,
      0.09 * search
    )
    closeFingers(b, 16, near, 0.58 * seize - 0.15 * reach + 0.31 * plunge)
    pivot(
      b[17],
      b[2],
      shoulder,
      0.072 * recoil + 0.106 * second,
      -0.037 * reach,
      0.097 * slip + 0.075 * brace
    )
    pivot(b[18], b[17], far.elbow, -0.102 * plunge, 0.053 * breath, -0.078 * reach + 0.11 * second)
    pivot(b[19], b[18], far.wrist, 0.082 * shiver + 0.026 * twitch, -0.14 * recoil, 0.16 * reach)
    closeFingers(b, 20, far, 0.34 * recoil + 0.38 * brace + 0.16 * second * (1 - plunge))
    for (const { hip, knee, ankle, slot } of legs) {
      const d = hip[0] < 0 ? -1 : 1
      const lag = d < 0 ? 0.12 : 0.31
      const tuck = second * pulse(t, 17.27 + lag, 17.97 + lag, 19.61 + lag, 21.53 + lag)
      const drag = second * pulse(t, 19.95 + lag, 20.48 + lag, 20.81 + lag, 21.75 + lag)
      pivot(b[slot], b[0], hip, 0.086 * tuck - 0.035 * drag, 0.031 * d * brace, 0.038 * d * tuck)
      pivot(
        b[slot + 1],
        b[slot],
        knee,
        0.117 * tuck + 0.18 * drag,
        0,
        d * (0.052 * drag + 0.011 * twitch)
      )
      pivot(b[slot + 2], b[slot + 1], ankle, -0.141 * tuck + 0.077 * drag, 0.052 * d * tuck)
    }
  }
  return { neck, animate }
}
