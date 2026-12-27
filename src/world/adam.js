import { refine } from './anatomy.js'
import * as T from 'three'
import { color, fb } from '../paint.js'
import { expression } from './acting.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'
import { join } from './sculpt.js'

const { smoothstep: ramp } = T.MathUtils
const { sin, cos, abs } = Math
const bell = (x, y = 0) => Math.exp(-x * x - y * y)
const chest = 32
const chalk = color(0xfff5d9),
  madder = color(0xcb7253),
  umber = color(0x75432a),
  terreVerte = color(0x85805f)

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
  const glaze = new T.Color()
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
      front = ramp(depth, 1.6, 7.4) * (1 - ramp(side, 12, 16.7)) * (1 - ramp(depth, 13, 17)),
      back = ramp(-depth, 2.4, 8.1) * (1 - ramp(side, 11, 16))
    const arch = sin(0.126 * side),
      // The near collarbone runs out to the loaded shoulder. The far
      // clavicle turns away with the ribcage and catches less light.
      brace = ramp(-u, 2, 13),
      collarLine = h - 740.2 + 3.3 * arch - 1.08 * brace,
      collar = bell(collarLine / 1.36, (side - 7.9) / 7.4) * (0.74 + 0.32 * brace),
      valley = bell((collarLine + 1.86) / 1.93, (side - 6.8) / 7.7),
      hollow = bell((h - 738.2) / 1.7, side / 1.92),
      tendon = bell((h - 731.6) / 6.1, (side - 1.6 - 0.32 * (736 - h)) / 1.07),
      // The braced arm draws the outer end of the pectoral up towards
      // the shoulder. Keep the breastbone narrow and the lower edge soft.
      edge = 755.4 - 0.057 * (side - 5.4) ** 2 - 1.1 * ramp(-u, 6, 12),
      plane = bell((side - 6.9) / 5.86, (h - edge + 5.1) / 5.39),
      fold = bell((side - 7.2) / 5.6, (h - edge) / 1.58),
      areola = bell((side - 8.7) / 1.31, (h - edge + 1.95) / 1.05),
      sternum = bell(side / 1.54, (h - 747) / 6.6),
      notch = bell(side / 2.08, (h - 755.7) / 2.37),
      ribs = h - 755.9 - 0.61 * side,
      margin = bell((side - 7.1) / 5.84, ribs / 1.97),
      underRibs = bell((side - 7.6) / 5.33, (ribs - 2.14) / 1.94),
      line = bell(side / 1.31, (h - 764.1) / 9.96),
      waist = bell((side - 3.45) / 4.27, (h - 765.7) / 8.74),
      oblique = bell((side - 8.4 + 0.18 * (h - 770)) / 1.9, (h - 769) / 5.73),
      belly = bell(side / 8.3, (h - 777.8) / 5.8),
      navel = bell(side / 1.34, (h - 773.8 + 0.15 * u) / 1.04),
      lip = bell(side / 1.53, (h - 775.1 + 0.15 * u) / 0.97),
      hip = bell((side - 10.8 - 0.36 * (776 - h)) / 2.58, (h - 776) / 4.56),
      blade = bell((side - 7.8 + 0.25 * (749 - h)) / 4.11, (h - 746) / 8.86),
      spine = bell(side / 1.88, (h - 757) / 17),
      lumbar = bell((side - 3.5) / 2.61, (h - 767.3) / 10.8),
      pit = bell((side - 13.77) / 3.11, (h - 749.7) / 4.95) * bell(depth / 5.2)

    let relief =
        front *
          (0.69 * collar -
            0.32 * valley -
            0.42 * hollow +
            0.54 * tendon +
            1.26 * plane -
            0.38 * fold +
            0.18 * areola -
            0.32 * sternum -
            0.46 * notch +
            0.56 * margin -
            0.24 * underRibs -
            0.24 * line +
            0.57 * waist -
            0.23 * oblique +
            0.87 * belly -
            0.72 * navel +
            0.15 * lip +
            0.59 * hip) +
        back * (0.62 * blade - 0.38 * spine + 0.54 * lumbar),
      light =
        front *
          (0.12 * collar -
            0.09 * valley -
            0.148 * hollow +
            0.09 * tendon +
            0.068 * plane -
            0.043 * fold -
            0.058 * sternum +
            0.064 * margin -
            0.041 * line -
            0.179 * navel +
            0.087 * lip +
            0.041 * waist +
            0.051 * belly +
            0.048 * hip) +
        back * (0.061 * blade - 0.091 * spine + 0.042 * lumbar) -
        0.168 * pit,
      rose = front * (0.42 * fold + 0.61 * hip + 0.6 * navel + 1.95 * areola),
      shade =
        front *
          (0.14 * fold +
            0.29 * areola +
            0.13 * notch +
            0.11 * underRibs +
            0.084 * oblique +
            0.3 * navel) +
        0.18 * pit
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

    if (y > 764 && x < 172) {
      // The lap turns forward while the pelvis stays planted. Continue
      // its last cross section around the back, easing out at ground level.
      const across = abs((x - 147) * cos(1.25) - z * sin(1.25)),
        rear = -(x - 147) * sin(1.25) - z * cos(1.25),
        seat = ramp(y, 764, 774) * (1 - ramp(y, 788, 795)) * (1 - arm),
        glute = seat * ramp(rear, -1, 7) * bell((across - 7.4) / 5.95, (y - 785.6) / 7.29),
        cleft = seat * ramp(rear, 2, 8) * bell(across / 1.84, (y - 787.2) / 6.32),
        flank = seat * bell((across - 15) / 2.72, (y - 783.7) / 6.18) * bell(rear / 7)
      // Follow the oblique fold from the soft belly into the raised side
      // of the lap. The rest of the hip rolls into the near thigh.
      const crease = y - 791.1 - 0.39 * (x - 150),
        lap = (1 - arm) * ramp(depth, 5, 9) * (1 - ramp(depth, 14, 19)),
        tuck = lap * bell((x - 150.6) / 7.2, crease / 1.82),
        roll = lap * bell((x - 147.7) / 8.2, (crease + 3.1) / 3.16)
      relief += 1.43 * glute - 0.81 * cleft + 0.65 * flank + 0.61 * roll - 0.68 * tuck
      light += 0.061 * glute + 0.038 * flank + 0.045 * roll - 0.083 * tuck
      rose += 0.55 * glute + 0.39 * flank + 0.81 * tuck
      shade += 0.39 * tuck + 0.33 * cleft
    }
    let spread = 0
    if (x > 152) {
      const dy = y - (near ? 807 : 803),
        along = 0.8 * (x - 184) + 0.6 * dy,
        across = 0.6 * (x - 184) - 0.8 * dy,
        knee = bell(along / 3.51, (across - 5.6) / 2.75),
        bend = bell((along - 1.6) / 2, (across + 5.2) / 2.9),
        calf = bell((along - 15.2) / 7.74, (across + 4.5) / 3.86),
        shin = bell((along - 16.1) / 9.08, (across - 4.92) / 1.59),
        thigh = bell((along + 13) / 8.42, (across - 5.1) / 4.17),
        // Retain the existing surface beneath the resting hand and on
        // the underside of the leg where it bears against the ground.
        free = ramp(Math.hypot(x - 176, y - 789, z + 4), 8, 13) * ramp(n.getY(i), -0.61, -0.14),
        quadriceps = bell((along + 21) / 11.4, (across - 4.4) / 4.31),
        outer = ramp(abs(z), 7.8, 12.4) * bell((along + 19) / 12, (across - 0.95) / 4.2),
        tendon = bell((along + 5.2) / 4.2, (across - 4.7) / 2.15),
        inner = (1 - ramp(abs(z), 0.82, 4.9)) * bell((along + 23) / 19.3),
        leg = ramp(x, 152, 165) * (1 - ramp(x, 201, 210)) * (1 - ramp(across, 9, 13)),
        // Widen the loaded side near the ground and soften the crest.
        splay = leg * outer * bell((y - 801) / 10.9) * ramp(z, 5, 12)
      spread = 1.28 * splay
      relief +=
        leg *
          (0.61 * knee -
            0.27 * bend +
            0.46 * calf +
            0.26 * shin +
            0.53 * thigh +
            free * (0.3 * quadriceps + 0.5 * outer - 0.19 * tendon)) -
        0.34 * splay * ramp(n.getY(i), 0.28, 0.78)
      light += leg * (0.054 * knee - 0.111 * bend + 0.061 * shin + 0.045 * thigh + 0.039 * outer)
      rose += leg * (1.09 * knee + 0.67 * bend + 0.42 * bell(along / 5.62))
      shade += leg * (0.17 * inner + 0.089 * tendon + 0.115 * bend)
    }
    // The shoulder falls away below his raised chin.
    const neck = 1 - ramp(y, 728, 738),
      fall = 1.36 * bell((u - 7.1) / 6.5, (y - 735.1) / 3.9)
    p.setXYZ(
      i,
      p.getX(i) + n.getX(i) * relief - 0.26 * neck * dx,
      p.getY(i) + n.getY(i) * relief - fall,
      z + n.getZ(i) * relief + spread + neck * (1.62 - 0.27 * z)
    )

    // Thin earth and madder over the pale ground. Vary the thickness
    // along the form and pick out the planes facing the panel's light.
    const scumble = fb(x * 0.71 + z * 0.37, y * 0.18 - z * 0.093),
      cool = 0.5 * (1 - n.getY(i)) + 0.4 * back + pit + 0.77 * front * valley,
      lit = ramp(0.76 * n.getZ(i) + 0.56 * n.getY(i) - 0.31 * n.getX(i), 0.17, 0.93),
      thickness = 1 + 0.19 * scumble
    glaze
      .setRGB(c.getX(i), c.getY(i), c.getZ(i) * (1.073 + 0.054 * cool))
      .lerp(terreVerte, 0.079 * cool)
      .lerp(chalk, 0.2 * lit * thickness)
      .lerp(madder, 0.146 * rose * thickness)
      .lerp(umber, shade * thickness)
      .multiplyScalar(1 + light + 0.031 * scumble)
    c.setXYZ(i, glaze.r, glaze.g, glaze.b)
  }
  g.computeVertexNormals()
  g.boundingBox = null
  f.surface(g, 0.29)
  bind(g, 0, chest, (x, y, z) => {
    const v = f.oy - y,
      load = (1 - ramp(f.ox + x, 123, 133)) * ramp(z, 4, 9)
    return (1 - ramp(v, 741, 777)) * (1 - load * ramp(v, 747, 767))
  })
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
      const at = f.ox + x,
        side = z > 4 ? 1 : -1,
        centre = 4 + 6.9 * side,
        heel = ramp(217 - at, 0, 5),
        pad = bell((at - 216.3) / 2.62, (z - centre) / 3.13),
        sole = ramp(f.oy - y, 829 + 2 * side, 833 + 2 * side),
        instep = bell((at - 221.1) / 2.23, (z - centre) / 2.36) * (1 - sole)
      p.setXYZ(
        i,
        x + 0.6 * heel,
        y + (f.oy - 830.4 - 2 * side - y) * 0.34 * heel - 0.64 * pad * sole + 0.43 * instep,
        z + (centre - z) * 0.31 * heel + (z - centre) * 0.11 * pad
      )
      flush = 0.23 * heel + 0.48 * ramp(f.ox + x, 224, 230)
    } else {
      const u = (x - wrist[0]) * ax - (y - wrist[1]) * ay,
        v = -(x - wrist[0]) * ay - (y - wrist[1]) * ax,
        h = z - wrist[2],
        knuckle = bell((u - 5.72) / 1.38),
        fold = ramp(u, 3, 12),
        seat = g.interior ? 0 : ramp(-u, 0.39, 2.02),
        pad = support ? bell((u - 2.45) / 2.36, v / 3.16) : 0,
        across = (support ? -v : v) * (1 - 0.27 * fold - 0.49 * seat + 0.21 * pad),
        run = u * (1 - 0.5 * seat),
        weight = support ? 0 : ramp(u, 0, 6)
      p.setXYZ(
        i,
        wrist[0] + ax * run - ay * across - weight * (0.62 * fold + 0.18 * h),
        wrist[1] - ay * run - ax * across - weight * 0.62 * fold,
        wrist[2] +
          h * (1 - 0.48 * seat - 0.22 * pad) +
          0.15 * knuckle -
          weight * (0.54 * across + 0.26 * fold)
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
      glance = pulse(s, 2.18, 2.8, 5.14, 6.11),
      attend = pulse(s, 2.69, 3.94, 4.76, 6.72),
      lift = pulse(s, 2.89, face.breathAt, face.breathAt, 6.25),
      ease = pulse(s, 5.86, 6.72, 7.57, 9.2),
      release = pulse(s, face.breathAt, 4.54, 4.87, 5.77),
      breath = lift + (1 - lift) * 0.114 * sin((6 * Math.PI * s) / 13),
      rest = drift(t, seed, 4, 3.1)
    // He braces on the planted palm, lifts his sternum and exhales.
    pivot(
      b[chest],
      b[0],
      diaphragm,
      -0.012 * breath,
      0.037 * attend,
      0.025 * breath - 0.011 * ease,
      0.49 * breath,
      1.42 * breath,
      0.42 * breath
    )
    pivot(
      b[face.slot],
      b[chest],
      neck,
      -0.053 * attend + 0.042 * ease + 0.013 * rest,
      0.13 + 0.14 * attend + 0.191 * ease + 0.019 * drift(t, seed, 9, 3.3),
      0.12 * attend - 0.064 * ease + 0.012 * rest
    )
    // The eyes reach the blessing first, then turn towards Eve as the
    // head follows. Keep the jaw open briefly after the breath.
    expression(
      b,
      face,
      Math.max(blink(t, seed), 0.88 * pulse(s, 5.41, 5.51, 5.57, 5.83)),
      0.43 + 0.21 * glance + 0.16 * ease + 0.055 * drift(t, seed, 14, 2.4),
      0.27 + 0.56 * glance - 0.33 * ease + 0.071 * rest,
      0.49 * glance + 0.078 * rest,
      0.14 * ease + 0.04 * rest,
      0.21 * lift + 0.34 * release
    )
  }
}
