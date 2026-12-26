import { refine } from './anatomy.js'
import * as T from 'three'
import { fb } from '../paint.js'
import { expression } from './acting.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'
import { join } from './sculpt.js'

const { smoothstep: ramp } = T.MathUtils
const { sin, cos, abs } = Math
const bell = (x, y = 0) => Math.exp(-x * x - y * y)
const chest = 32

function endsOfLimbs(f, p, count) {
  // The previous subdivision pulled alternate points of each cut back
  // into the limb. Seat each rim just inside its hand or heel.
  const ends = [
    [f.p(122, 809, 13), [-1, -9, 0]],
    [f.p(172, 784, -4), [4, -3, 2]],
    [f.p(216, 832, 11), [5, -4, 1]],
    [f.p(216, 828, -3), [5, -4, 1]],
  ].map(([at, axis]) => [new T.Vector3(...at), new T.Vector3(...axis).normalize()])
  const point = new T.Vector3()
  for (let i = 0; i < count.length; i++) {
    if (count[i] !== 3 || f.oy - p[3 * i + 1] < 780) continue
    const x = f.ox + p[3 * i]
    const [at, axis] = ends[x < 135 ? 0 : x < 200 ? 1 : p[3 * i + 2] > 4 ? 2 : 3]
    point
      .fromArray(p, 3 * i)
      .sub(at)
      .projectOnPlane(axis)
      .multiplyScalar(0.82)
      .add(at)
      .toArray(p, 3 * i)
  }
}

function model(f, g, face) {
  refine(
    g,
    (p, count) => endsOfLimbs(f, p, count),
    (y) => 0.72 * (1 - ramp(f.oy - y, 744, 753))
  )
  const { position: p, normal: n, color: c } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = f.ox + p.getX(i),
      y = f.oy - p.getY(i),
      z = p.getZ(i)

    // Invert the sitter's winding spine. Ridges run across the clavicle
    // and down the sternum in this frame, even on the far shoulder.
    const turn = 0.76 + (y - 740) * 0.0104,
      dx = x - (135.74 + 0.194 * (y - 740) + 1.7 * ramp(y, 767, 786)),
      u = dx * cos(turn) - z * sin(turn),
      side = abs(u),
      depth = dx * sin(turn) + z * cos(turn),
      h = y - 0.062 * u,
      front = ramp(depth, 1.6, 7.4) * (1 - ramp(side, 12, 16.7)),
      back = ramp(-depth, 2.4, 8.1) * (1 - ramp(side, 11, 16))
    const arch = sin(0.126 * side),
      collar = bell((h - 740.2 + 3.3 * arch) / 1.22, (side - 7.9) / 7.4),
      valley = bell((h - 738.4 + 3.4 * arch) / 1.66, (side - 6.8) / 7.7),
      hollow = bell((h - 738.2) / 1.7, side / 1.92),
      tendon = bell((h - 731.6) / 6.1, (side - 1.6 - 0.32 * (736 - h)) / 1.07),
      plane = bell((side - 7.12) / 5.64, (h - 747.6 + 0.107 * side) / 5.34),
      fold = bell((side - 7.86) / 5.1, (h - 753.4 + 0.02 * side * side) / 1.86),
      margin = bell((side - 7.4) / 5.84, (h - 754.1 - 0.53 * side) / 1.73),
      line = bell(side / 1.37, (h - 755.7) / 15.8),
      navel = bell(side / 1.2, (h - 769.7) / 1.01),
      waist = bell((side - 4.1) / 4.98, (h - 768.4) / 8.74),
      hip = bell((side - 10.8 - 0.36 * (776 - h)) / 2.18, (h - 776) / 4.56),
      blade = bell((side - 7.8 + 0.25 * (749 - h)) / 4.11, (h - 746) / 8.86),
      spine = bell(side / 1.88, (h - 757) / 17),
      pit = bell((side - 13.77) / 3.11, (h - 749.7) / 4.95) * bell(depth / 5.2)

    let relief =
        front *
          (0.69 * collar -
            0.32 * valley -
            0.42 * hollow +
            0.54 * tendon +
            0.98 * plane -
            0.33 * fold +
            0.48 * margin -
            0.34 * line -
            0.61 * navel +
            0.49 * waist +
            0.57 * hip) +
        back * (0.62 * blade - 0.38 * spine),
      light =
        front *
          (0.12 * collar -
            0.09 * valley -
            0.148 * hollow +
            0.09 * tendon +
            0.057 * plane -
            0.076 * fold +
            0.053 * margin -
            0.068 * line -
            0.235 * navel +
            0.034 * waist +
            0.048 * hip) +
        back * (0.061 * blade - 0.091 * spine) -
        0.168 * pit,
      rose = front * (0.71 * fold + 0.52 * hip + 0.78 * navel)
    // The near arm takes the weight, the other bends towards the lap.
    const near = z > 0,
      armX = near ? 121 + 0.053 * (y - 754) : 151 + 0.17 * (y - 754) + 0.83 * Math.max(0, y - 768),
      armZ = near ? 12.5 : -11.4,
      arm = 1 - ramp(Math.hypot(x - armX, z - armZ), 5.7, 8.4)
    if (arm > 0) {
      const across = (x - armX) * 0.74 + (z - armZ) * 0.67
      const cap = bell((y - 742) / 5.17),
        muscle = bell((y - 755) / 6.45, (across - 3.62) / 3.12),
        elbow = bell((y - 768) / 3.06, (across - 3.31) / 2.01),
        forearm = bell((y - 776) / 5.2, (across + 1.2) / 3.34)
      relief += arm * (0.68 * cap + 0.49 * muscle - 0.29 * elbow + 0.34 * forearm)
      light += arm * (0.068 * cap + 0.052 * muscle - 0.118 * elbow + 0.042 * forearm)
      rose += arm * (0.87 * cap + 0.63 * elbow + 0.46 * bell((y - 768) / 5.3))
    }
    if (x > 152) {
      const dy = y - (near ? 807 : 803),
        along = 0.8 * (x - 184) + 0.6 * dy,
        across = 0.6 * (x - 184) - 0.8 * dy,
        knee = bell(along / 3.51, (across - 5.6) / 2.75),
        bend = bell((along - 1.6) / 2, (across + 5.2) / 2.9),
        calf = bell((along - 15.2) / 7.74, (across + 4.5) / 3.86),
        shin = bell((along - 16.1) / 9.08, (across - 4.92) / 1.59),
        thigh = bell((along + 13) / 8.42, (across - 5.1) / 4.17),
        leg = ramp(x, 152, 165) * (1 - ramp(x, 201, 210)) * (1 - ramp(across, 9, 13))
      relief += leg * (0.61 * knee - 0.27 * bend + 0.46 * calf + 0.26 * shin + 0.53 * thigh)
      light += leg * (0.044 * knee - 0.111 * bend + 0.061 * shin + 0.038 * thigh)
      rose += leg * (1.09 * knee + 0.67 * bend + 0.42 * bell(along / 5.62))
    }
    // The shoulder falls away below his raised chin.
    const neck = 1 - ramp(y, 728, 738),
      fall = 1.36 * bell((u - 7.1) / 6.5, (y - 735.1) / 3.9)
    p.setXYZ(
      i,
      p.getX(i) + n.getX(i) * relief - 0.26 * neck * dx,
      p.getY(i) + n.getY(i) * relief - fall,
      z + n.getZ(i) * relief + neck * (1.62 - 0.27 * z)
    )

    const scumble = fb(x * 0.71 + z * 0.37, y * 0.18 - z * 0.093),
      cool = 0.5 * (1 - n.getY(i)) + 0.4 * back + pit + 0.77 * front * valley,
      value = 1 + light + 0.032 * scumble
    c.setXYZ(
      i,
      c.getX(i) * value * (1 - 0.041 * cool + 0.01 * rose),
      c.getY(i) * value * (1 - 0.047 * rose),
      c.getZ(i) * value * (1.075 + 0.084 * cool - 0.052 * rose)
    )
  }
  g.computeVertexNormals()
  g.boundingBox = null
  f.surface(g, 0.29)
  bind(g, 0, chest, (_, y) => 1 - ramp(f.oy - y, 741, 777))
  for (let i = 0; i < p.count; i++) {
    const y = f.oy - p.getY(i)
    if (y < 734)
      g.attributes.joints.setXYZ(i, chest, face.slot, Math.round(233 * (1 - ramp(y, 724, 734))))
  }
}

// The supporting thumb points down into the grass. The opposite hand
// rests nearly edge-on against the leg. Preserve both wrist pivots.
function extremity(f, g) {
  const { position: p, color: c } = g.attributes
  const start = f.ox + p.getX(0),
    foot = start > 200,
    support = start < 137,
    wrist = support ? f.p(122, 809, 13) : f.p(172, 784, -4),
    angle = support ? 2.54 : 0.86,
    ax = cos(angle),
    ay = sin(angle)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    let flush
    if (foot) {
      const heel = ramp(217 - f.ox - x, 0, 5)
      const side = z > 4 ? 1 : -1
      p.setXYZ(
        i,
        x + 0.6 * heel,
        y + (f.oy - 830.4 - 2 * side - y) * 0.34 * heel,
        z + (4 + 6.9 * side - z) * 0.31 * heel
      )
      flush = 0.23 * heel + 0.48 * ramp(f.ox + x, 224, 230)
    } else {
      const u = (x - wrist[0]) * ax - (y - wrist[1]) * ay,
        v = -(x - wrist[0]) * ay - (y - wrist[1]) * ax,
        h = z - wrist[2],
        knuckle = bell((u - 5.72) / 1.38),
        fold = ramp(u, 3, 12),
        seat = g.interior ? 0 : ramp(-u, 0.39, 2.02),
        across = (support ? -v : v) * (1 - 0.27 * fold - 0.49 * seat),
        run = u * (1 - 0.5 * seat),
        weight = support ? 0 : ramp(u, 0, 6)
      p.setXYZ(
        i,
        wrist[0] + ax * run - ay * across - weight * (0.62 * fold + 0.18 * h),
        wrist[1] - ay * run - ax * across - weight * 0.62 * fold,
        wrist[2] + h * (1 - 0.48 * seat) + 0.15 * knuckle - weight * (0.54 * across + 0.26 * fold)
      )
      flush = 0.33 * knuckle + 0.41 * fold
    }
    c.setXYZ(
      i,
      c.getX(i) * 0.991,
      c.getY(i) * (1.017 - 0.056 * flush),
      c.getZ(i) * (1.107 - 0.068 * flush)
    )
  }
  if (support) {
    const indices = g.index.array
    for (let i = 0; i < indices.length; i += 3) {
      const b = indices[i + 1]
      indices[i + 1] = indices[i + 2]
      indices[i + 2] = b
    }
  }
  g.computeVertexNormals()
  if (!foot) join(g, wrist, [3.9, 3.6, 3.5], 0.78)
}

// Tuck the locks behind the ears. The hair in the panel ends at the nape,
// with a row of short hooks picking up the light along the outer edge.
function portrait(g, face) {
  const { position: p, color: c, joints: j } = g.attributes,
    hair = j.getX(0) === face.slot && j.getY(0) === 0,
    skull = j.getX(0) === face.slot && j.getY(0) === face.slot,
    pt = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    pt.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = pt,
      u = abs(x)
    if (hair) {
      const ear = ramp(u, 0.39, 0.73) * ramp(z, -0.38, 0.25),
        tip = Math.max(0, -y) * ramp(-y, 0, 0.6),
        drop = ramp(-y, -0.33, 0.27),
        curl = 10.8 * y + 8.5 * x + 4.6 * z,
        wave = drop * (0.048 * sin(curl) + 0.011 * sin(curl * 2.3 + x))
      pt.x *= 1 + wave - 0.14 * ear * drop + 0.042 * tip
      pt.y +=
        0.094 * ramp(z, 0.28, 0.68) * bell((y - 0.44) / 0.32) +
        tip * (0.192 + 0.17 * ear + 0.033 * sin(12 * x + 4 * z)) +
        0.013 * drop * cos(curl)
      pt.z += wave * z + 0.061 * tip - ear * drop * 0.36
      const glint = bell((sin(curl - 1.32) - 1) / 0.41) * drop,
        pigment =
          (g.type === 'TubeGeometry' ? 0.986 : 0.816) +
          0.22 * glint +
          0.147 * sin(31 * x + 27 * z + 2.7 * y) +
          0.061 * sin(74 * z - 4.4 * y) +
          0.099 * y
      c.setXYZ(i, c.getX(i) * pigment, c.getY(i) * pigment, c.getZ(i) * (pigment + 0.084))
      // The ends settle on the moving shoulder rather than in world space.
      j.setY(i, chest)
    } else {
      const forward = ramp(z, 0.13, 0.57),
        jaw = ramp(-y, 0.29, 0.89),
        chin = forward * bell(x / 0.27, (y + 0.76) / 0.129),
        bridge = forward * bell(x / 0.118, (y + 0.114) / 0.16),
        mouth = forward * bell(x / 0.25, (y + 0.482) / 0.146)
      // Move the lids, lips and nose contours in the same frame as the head.
      pt.x *= 1 - 0.139 * jaw - 0.036 * forward - 0.044 * mouth
      pt.y -= 0.024 * mouth + 0.019 * jaw
      pt.z += 0.034 * bridge + 0.039 * chin + 0.017 * mouth
      if (skull && c.getX(i) > 0.58) {
        const cheek =
            forward * bell((u - 0.392) / 0.195, (y + 0.17) / 0.16) +
            1.9 * ramp(u, 0.59, 0.74) * bell((y + 0.12) / 0.19),
          temple = bell((u - 0.531) / 0.142, (y - 0.169) / 0.229),
          wash = fb(11 * x + 4.2 * z, 4.81 * y - 1.9 * z),
          light =
            1 +
            0.038 * wash +
            0.067 * chin +
            0.082 * bridge -
            0.082 * temple +
            0.053 * forward * bell(x / 0.432, (y - 0.353) / 0.193)
        c.setXYZ(
          i,
          c.getX(i) * light,
          c.getY(i) * light * (1 - 0.049 * cheek),
          c.getZ(i) * light * (1.104 - 0.073 * cheek + 0.077 * temple)
        )
      }
    }
    pt.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, pt.x, pt.y, pt.z)
  }
  if ((hair || skull) && g.type !== 'TubeGeometry') g.computeVertexNormals()
}

// A small returning lock at each temple breaks the straight edge over
// the ear. A finer line of yellow ochre follows its outer curve.
function temples(f, face) {
  for (const side of [-1, 1]) {
    const arc = [
      [0.48, 0.59, 0.37],
      [0.644, 0.403, 0.345],
      [0.707, 0.241, 0.259],
      [0.69, 0.117, 0.212],
      [0.656, -0.018, 0.258],
      [0.648, -0.074, 0.295],
      [0.619, -0.12, 0.249],
      [0.596, -0.152, 0.177],
    ]
    for (const light of [false, true]) {
      const path = arc.map(([x, y, z], i) => {
        const edge = sin((Math.PI * i) / (arc.length - 1))
        const pt = new T.Vector3(
          side * (x + (light ? 0.029 * edge : 0)),
          y + side * 0.026 * edge,
          z + (light ? 0.022 * edge : 0)
        )
        return pt.multiplyScalar(face.h).applyMatrix4(face.frame).toArray()
      })
      const radii = light ? [0.003, 0.048, 0.071, 0.035, 0.002] : [0.044, 0.56, 0.48, 0.291, 0.019]
      bind(f.curl(path, radii, light ? 0xb68442 : 0x73501f, 25, 8), face.slot)
    }
  }
}

export function adam(f, start, face) {
  // skinCage prepends the joined skin. The hands, feet and portrait follow
  // the shapes that were present when sitter was called.
  model(f, f.shapes[0], face)
  for (const g of f.shapes.slice(start + 1)) {
    if (g.attributes.joints) portrait(g, face)
    else extremity(f, g)
  }
  temples(f, face)
  const diaphragm = f.p(141, 766, 0),
    neck = f.p(134, 731, 1.6),
    seed = 95.43
  face.voice = ['sigh', 11, 0.14, 17, 0.95, 'silk']
  face.breathAt = 4.12
  return ({ b }, t) => {
    const s = t % 13,
      attend = pulse(s, 2.61, 3.82, 6.19, 7.94),
      lift = pulse(s, 2.83, face.breathAt, 4.23, 6.19),
      ease = pulse(s, 5.47, 6.49, 7.52, 9.2),
      breath = lift + (1 - lift) * 0.164 * sin(1.68 * t + 0.39 * sin(t * 0.72)),
      rest = drift(t, seed, 4, 3.1)
    // He braces on the planted palm, lifts his sternum and exhales.
    pivot(
      b[chest],
      b[0],
      diaphragm,
      0.015 * breath,
      0.048 * attend,
      0.022 * breath - 0.011 * ease,
      0.71 * breath,
      1.46 * breath,
      0.25 * breath
    )
    pivot(
      b[face.slot],
      b[chest],
      neck,
      -0.073 * attend + 0.041 * ease + 0.026 * rest,
      0.097 + 0.162 * attend + 0.195 * ease + 0.027 * drift(t, seed, 9, 3.3),
      0.097 * attend - 0.079 * ease + 0.018 * rest
    )
    // The eyes reach the blessing first, then turn towards Eve as the
    // head follows. Keep the jaw open briefly after the breath.
    const glance = pulse(s, 2.64, 2.89, 5.38, 5.72),
      release = pulse(s, 4.06, 4.52, 4.91, 5.72)
    expression(
      b,
      face,
      Math.max(blink(t, seed), 0.88 * pulse(s, 5.41, 5.51, 5.57, 5.83)),
      0.41 + 0.28 * glance + 0.16 * ease + 0.074 * drift(t, seed, 14, 2.4),
      0.12 + 0.61 * glance - 0.31 * ease + 0.11 * rest,
      0.61 * pulse(s, 2.72, 3.47, 4.18, 5.49) + 0.14 * rest,
      0.236 * ease + 0.061 * rest,
      0.28 * lift + 0.33 * release
    )
  }
}
