import { Color, MathUtils, Matrix4, Vector3 } from 'three'
import { color, fb, mix, TAU } from '../paint.js'
import { refine } from './anatomy.js'
import { expression } from './acting.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'

const { sin, cos, abs } = Math
const { smoothstep } = MathUtils
const spot = (x, y = 0) => Math.exp(-x * x - y * y)
const shoulder = 33
const heldWrist = [272, 736, 22],
  freeWrist = [329, 765, 11]

// The shins overlap in the panel. The far heel turns into the short,
// inward-pointing foot; the near foot continues down and slightly back.
// Carry the heel shift through both meshes where the ankles meet.
function kneelingFoot(x, y, z) {
  const near = smoothstep(z, -7, -1)
  const shin = smoothstep(x, 324, 341) * smoothstep(y, 804, 817)
  const toe = smoothstep(y, 818 + 2 * near, 833 + 2 * near)
  return [
    x + shin * mix(4.55, 3.85, near) - toe * mix(9.2, 2.67, near),
    y - (1 - near) * (2.7 * shin + 2.6 * toe),
  ]
}

// Ease the four cut edges into the hands and feet before smoothing the limbs.
function sockets(f, p, count) {
  const anchors = [
    [f.p(...heldWrist), [-4, -2, 4]],
    [f.p(...freeWrist), [0, -1, 0]],
    [f.p(339, 817, -10), [2, -4, 0]],
    [f.p(343, 821, 2), [2, -4, 0]],
  ].map(([o, d]) => [new Vector3(...o), new Vector3(...d).normalize()])
  const v = new Vector3()
  for (let i = 0; i < count.length; i++) {
    if (count[i] !== 3) continue
    v.fromArray(p, 3 * i)
    const y = f.oy - v.y
    if (y < 715) continue
    const [o, d] = anchors[y < 750 ? 0 : y < 780 ? 1 : v.z < -4 ? 2 : 3]
    v.sub(o)
      .projectOnPlane(d)
      .multiplyScalar(y < 780 ? 0.86 : 0.78)
      .add(o)
      .toArray(p, 3 * i)
  }
}

const chalk = color(0xfff5d7),
  earth = color(0x976149),
  rose = color(0xdf896a),
  ochre = color(0xc68b5e),
  halfLight = color(0xadbaaf),
  reflected = color(0x958759)

// Soften both shoulder seams on the coarse mesh. After subdivision,
// fair just the turn of the chest below the near socket.
function smoothSurface(f, g, chest = false) {
  const { position: p } = g.attributes
  const tris = g.index.array,
    caps = new Map()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    const r = chest
      ? 1.45 * Math.hypot(x - 315, y - 722, z - 13)
      : Math.min(Math.hypot(x - 302, y - 715, z + 6), Math.hypot(x - 323, y - 715, z - 9))
    if (r < 12) caps.set(i, { gain: 0.61 * (1 - smoothstep(r, 6, 12)), ring: [], mean: new Vector3() })
  }
  for (let i = 0; i < tris.length; i += 3)
    for (let j = 0; j < 3; j++) caps.get(tris[i + j])?.ring.push(tris[i + ((j + 1) % 3)])
  const point = new Vector3()
  for (let pass = 0; pass < 3; pass++) {
    for (const [i, { gain, ring, mean }] of caps) {
      if (!ring.length) continue
      mean.setScalar(0)
      for (const j of ring) mean.add(point.fromBufferAttribute(p, j))
      mean.divideScalar(ring.length).lerp(point.fromBufferAttribute(p, i), 1 - gain)
    }
    for (const [i, { mean, ring }] of caps) if (ring.length) p.setXYZ(i, mean.x, mean.y, mean.z)
  }
}

function figure(f, g, face) {
  smoothSurface(f, g)
  refine(g, (p, count) => sockets(f, p, count))
  const { position: p, color: c, normal: n } = g.attributes
  const dye = new Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    // The line of the sternum twists away from the viewer towards the hips.
    const a = 0.78 + (y - 712) * 0.0105,
      axis = 313.6 - 5.68 * smoothstep(y, 716, 743),
      side = (x - axis) * cos(a) + z * sin(a),
      u = abs(side),
      depth = z * cos(a) - (x - axis) * sin(a)
    const front = smoothstep(depth, 1, 6) * (1 - smoothstep(u, 11, 15))
    const clavicle = 710.5 - 0.24 * u + 0.013 * u * u
    const collar = spot((u - 6.1) / 5.3, (y - clavicle) / 1.65)
    const throat = spot((u - 2.2 + 0.27 * (y - 705)) / 1.25, (y - 703) / 5.3)
    const hollow = spot(u / 2.7, (y - 708.7) / 1.96)
    const relief = front * (0.54 * collar + 0.49 * throat - 0.52 * hollow)
    // The painted chest is more open to the viewer than the shoulder
    // sockets. Trace it in a separate frame, turning towards the navel
    // at (301, 750). Taper back into the original cage below the hips.
    const turn = smoothstep(y, 720, 750)
    const angle = 0.32 + 0.36 * turn
    const dx = x - (313.9 - 4.4 * turn)
    const across = dx * cos(angle) + z * sin(angle)
    const forward = z * cos(angle) - dx * sin(angle)
    const width = abs(across)
    const trunk =
      smoothstep(y, 708, 717) *
      (1 - smoothstep(y, 755, 764)) *
      smoothstep(x, 296 - 4 * turn, 299 - 4 * turn) *
      (1 - smoothstep(x, 321.5, 324))
    const plane = trunk * smoothstep(forward, 2.2, 9.1) * (1 - smoothstep(width, 7.4, 11.9))
    // Fit a single curved section through the sternum and both sides.
    // The shadow follows the lower arc, higher under the extended arm.
    const h = y - 721.2 - 0.117 * across
    const r = width - 7.2
    const rib = spot(r / 4.38, h / (h < 0 ? 5.9 : 3.8))
    const fold = spot(r / 4.1, (h - 4.0 + 0.105 * r * r) / 1.55)
    const chest = 10.56 - 0.024 * across * across + 3.91 * rib - 0.42 * fold
    // Retain the curvature where the surface turns under the near arm.
    const base = mix(forward, 10.15, 0.77 * smoothstep(across, 3, 8))
    const waist = spot((y - 736.7) / 5.6)
    const belly = spot((y - 748.7) / 9.3, across / 8.6)
    const navel = spot((y - 749.8) / 1.05, across / 1.22)
    const lift =
      plane * (0.91 * spot((y - 721) / 8.8) * (chest - base) - 0.48 * waist + 0.93 * belly - 0.62 * navel)
    // Follow the long left contour from the ribs to the abdomen and the
    // shorter concave line between the near waist and the hanging hand.
    const hip = spot((y - 755.6) / 10.2)
    const far = 1 - smoothstep(dx, -9, -2)
    const contour =
      trunk *
      (far * (smoothstep(y, 716, 724) * 2.46 * spot((y - 726.4) / 8.3) + 1.68 * spot((y - 748) / 9.8)) +
        smoothstep(dx, 3, 10) * (2.47 * hip - 1.16 * waist))
    const slim = 0.087 * spot((y - 702) / 5, side / 8.2) * side
    const neck = 1 - smoothstep(y, 695.5, 704)
    const near = smoothstep(z, 4, 8) * smoothstep(x, 321, 325)
    const elbow = near * spot((y - 735) / 2.1, (x - 327) / 2.45)
    const arm = near * (0.49 * spot((y - 717) / 5.1) + 0.24 * spot((y - 744) / 5.64))
    const kneeSide = smoothstep(z, -5, 5)
    const kneeX = mix(306.2, 312, kneeSide)
    const kneeY = mix(795.8, 800, kneeSide)
    const patella = spot((y - kneeY) / 3.7, (x - kneeX) / 3.2)
    const kneeFold = spot((y - kneeY + 0.21 * (x - kneeX - 7)) / 1.45, (x - kneeX - 7) / 3.7)
    const round = arm - 0.29 * elbow + 0.64 * patella - 0.34 * kneeFold

    // The shaded edge under the extended forearm ends before the clasp.
    const reach = smoothstep(x, 278, 282) * (1 - smoothstep(x, 287, 292))
    const acrossArm = y - 736 + 0.52 * (x - 272)
    const underside = reach * smoothstep(acrossArm, 0.3, 3.6)
    const forearm = reach * spot((acrossArm + 0.8) / 2.25) * smoothstep(n.getZ(i), 0.16, 0.83)

    // Continue the near shoulder's twist over the hidden back. The inner
    // blade edges converge lower down, above the hollow of the waist.
    const back = smoothstep(-depth, 3.6, 8.4) * (1 - smoothstep(u, 10, 14))
    const bladeY = y - 720.7 - 0.22 * side
    const shoulderBlade = back * spot((u - 6.3 + 0.2 * bladeY) / 3.15, bladeY / 6.3)
    const lumbar = back * spot((u - 3.8) / 3.45, (y - 740.3) / 8.1)
    const spine = back * spot(u / 1.8, (y - 731.9) / 13.2)
    const pelvis = back * spot((u - 6.4) / 4.5, (y - 758.8 + 0.24 * side) / 9.2)
    const sacrum = back * spot(u / 3.75, (y - 752) / 8.3)
    const backRelief = 1.18 * shoulderBlade + 0.47 * lumbar - 0.43 * spine + 0.97 * pelvis - 0.47 * sacrum
    const reliefDepth = relief - backRelief
    const [footX, footY] = kneelingFoot(x, y, z)
    p.setXYZ(
      i,
      footX -
        f.ox -
        sin(a) * reliefDepth -
        cos(a) * slim +
        round * n.getX(i) +
        contour -
        sin(angle) * lift,
      f.oy - footY + 3.12 * neck + round * n.getY(i),
      z +
        cos(a) * reliefDepth -
        sin(a) * slim +
        2.87 * neck +
        round * n.getZ(i) +
        cos(angle) * lift +
        0.37 * forearm
    )

    // Translucent earth beneath bone, pale ridges and reflected green at
    // the shadow edge. The same brushwork continues around the far side.
    const shade = spot((y - 701) / 4.2, u / 7.7) + 0.6 * spot((y - 719) / 8.7, (u - 13.5) / 3.3)
    const joints = spot((y - 737) / 6, (x - 330) / 4.6) + spot((y - 728) / 5, (x - 288) / 6)
    const knee = spot((y - kneeY) / 4.7, (x - kneeX) / 5.9)
    const flank = trunk * spot((across - 10.4) / 5.6, (y - 739) / 16)
    const under = plane * spot((y - 759.4 + 0.065 * across * across) / 2.5, across / 8.8)
    const blush = plane * spot(r / 1.65, (h - 0.13) / 1.33)
    const stroke =
      0.037 * fb(0.31 * x + 0.12 * z, 0.142 * y + 0.09 * z) +
      0.029 * trunk * fb(0.53 * across + 0.16 * forward, 0.083 * y + 0.29 * belly)
    dye
      .lerp(
        chalk,
        0.12 +
          front * (0.31 * collar + 0.17 * throat) +
          plane * (0.23 * rib + 0.32 * belly) +
          0.24 * forearm
      )
      .lerp(
        earth,
        0.29 * shade + front * 0.33 * hollow + plane * (0.26 * fold + 0.49 * navel) + 0.16 * elbow
      )
      .lerp(ochre, 0.38 * blush + 0.19 * under + 0.1 * waist * flank)
      .lerp(rose, 0.22 * joints + 0.18 * knee)
      .lerp(
        halfLight,
        0.27 * flank +
          0.12 * trunk * hip * smoothstep(-forward, 1, 9) +
          0.19 * shoulderBlade +
          0.065 * pelvis
      )
      .lerp(
        reflected,
        0.15 * smoothstep(-depth, 3, 12) + 0.21 * underside + 0.12 * spine + 0.14 * kneeFold
      )
      .multiplyScalar(
        1 + stroke + 0.046 * (plane * rib + front * (collar + throat)) + 0.045 * knee + 0.051 * round
      )
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  smoothSurface(f, g, true)
  g.computeVertexNormals()
  f.surface(g, 0.29)
  bind(g, 0, shoulder, (x, y) => (1 - smoothstep(f.oy - y, 714, 744)) * smoothstep(x + f.ox, 282, 304))
  const { joints } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const neck = 1 - smoothstep(f.oy - p.getY(i), 694, 705)
    if (neck) joints.setXYZ(i, shoulder, face.slot, Math.round(255 * neck))
  }
}

// Keep the clasp fixed at the carpus. The fingers hang below the sleeve.
function handsAndFeet(f, parts) {
  const turn = (center, rotation) =>
    new Matrix4()
      .makeTranslation(...center)
      .multiply(rotation)
      .multiply(new Matrix4().makeTranslation(...center.map((v) => -v)))
  const heldAngle = 2.1,
    freeAngle = 1.43
  const held = turn(f.p(...heldWrist), new Matrix4().makeRotationZ(3.17 - heldAngle))
  const free = turn(
    f.p(...freeWrist),
    new Matrix4().makeRotationAxis(new Vector3(cos(freeAngle), -sin(freeAngle), 0), 2.62)
  )
  for (const g of parts) {
    const { position: p, color: c } = g.attributes
    const hand = f.oy - p.getY(0) < 790 ? (p.getX(0) + f.ox < 285 ? held : free) : null
    if (hand) {
      g.applyMatrix4(hand)
      if (g.interior) g.interior.centre = new Vector3(...g.interior.centre).applyMatrix4(hand).toArray()
    }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + f.ox
      const y = f.oy - p.getY(i)
      const z = p.getZ(i)
      if (hand) {
        const clasped = hand === held
        const [wx, wy] = clasped ? heldWrist : freeWrist
        const angle = clasped ? heldAngle : freeAngle
        const along = (x - wx) * cos(angle) + (y - wy) * sin(angle)
        const across = -(x - wx) * sin(angle) + (y - wy) * cos(angle)
        const bend = smoothstep(along, 5.65, 12.8)
        const lift = (clasped ? 0.39 : 0.68) * bend
        const spread = (clasped ? 0.1 : 0.13) * across * bend
        const curl = (clasped ? 1.61 - 0.12 * across : 1.03 + 0.18 * across) * bend
        const thumb = clasped ? smoothstep(across, 3.55, 5.7) * (1 - smoothstep(along, 5.9, 8.2)) : 0
        p.setXYZ(
          i,
          p.getX(i) - lift * cos(angle) - spread * sin(angle) + (clasped ? -3.2 * thumb : 1.95 * bend),
          p.getY(i) + lift * sin(angle) - spread * cos(angle),
          z - curl
        )
      } else {
        const [footX, footY] = kneelingFoot(x, y, z)
        p.setXY(i, footX - f.ox, f.oy - footY)
      }
      const shade =
        0.035 * spot((y - 738) / 4.9) - 0.05 * spot((y - 819) / 5.3) + 0.045 * spot((y - 765) / 1.8)
      c.setXYZ(i, c.getX(i) * (1 - shade), c.getY(i) * (1 - shade), c.getZ(i) * (1 - shade))
    }
    g.computeVertexNormals()
  }
}

function complexion(g, face, base) {
  const { position: p, color: c, joints } = g.attributes
  const local = new Vector3(),
    dye = new Color()
  const lids = joints.getY(0) === face.slot + 4 || joints.getY(0) === face.slot + 5
  for (let i = 0; i < p.count; i++) {
    local.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = local,
      u = abs(x)
    const front = smoothstep(z, 0.15, 0.56)
    const cheek = front * spot((u - 0.39) / 0.23, (y + 0.19 - 0.039 * x) / 0.124)
    const bridge = front * spot(x / 0.083, (y + 0.091) / 0.23)
    const brow = front * spot((u - 0.25) / 0.21, (y - 0.11) / 0.081)
    const chin = spot((y + 0.68) / 0.21)
    // A light forehead, fine straight bridge and nearly level mouth.
    local.x *= 1 - 0.052 * chin
    local.y -= 0.017 * front * spot((u - 0.164) / 0.063, (y + 0.49) / 0.074)
    local.z += 0.019 * cheek + 0.016 * bridge + 0.015 * front * spot(y / 0.4, x / 0.19)
    local.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, local.x, local.y, local.z)
    if (base || lids) {
      dye
        .fromBufferAttribute(c, i)
        .lerp(chalk, 0.21 * front * spot((y - 0.4) / 0.23, x / 0.44) + 0.098 * bridge)
        .lerp(rose, 0.19 * cheek)
        .lerp(earth, 0.14 * brow + 0.071 * chin)
        .multiplyScalar(
          1 + 0.026 * fb(12 * x, 5.3 * y) - 0.047 * front * spot((u - 0.55) / 0.081, (y - 0.1) / 0.53)
        )
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
  }
  if (base) g.computeVertexNormals()
}

// Fan out the long locks in the panel's vertical frame. Keep the radius
// of each lock and its fine filaments together as the head inclines.
function tresses(f, g, face) {
  const { position: p, color: c } = g.attributes
  const local = new Vector3()
  for (let i = 0; i < p.count; i++) {
    const y = f.oy - p.getY(i)
    const fall = smoothstep(y, 690.7, 719)
    local.fromBufferAttribute(p, i).applyMatrix4(face.inverse)
    const u = local.x / 0.975,
      v = local.z + 0.93 + 0.065 * Math.max(0, -local.y)
    const direction = Math.atan2(u, v)
    const t = ((direction < 0 ? TAU : 0) + direction - 0.92) / 4.45
    const wave = 0.53 * y + 17 * t + 1.28 * sin(y * 0.19 - 5 * t)
    if (fall) {
      const ends = smoothstep(y, 730, 768)
      const nearLock = 1 - smoothstep(t, 0.15, 0.44)
      const farLock = smoothstep(t, 0.68, 0.92)
      const shoulderLine = smoothstep(y, 700, 728)
      const curlIn = smoothstep(y, 746, 768)
      const a = 3.1 * t - 0.28 + 0.042 * sin(wave)
      const ridge = Math.hypot(u, v) - 10.65 + 0.81 * cos(wave)
      const x =
        313.5 -
        2 * ends +
        (20.86 - 1.53 * ends + ridge) * cos(a) +
        nearLock * (2.85 * shoulderLine - 4.4 * curlIn)
      const z =
        -1 -
        6 * t -
        (14.95 + 1.23 * ends + ridge) * sin(a) -
        nearLock * (1.7 * shoulderLine + 1.38 * curlIn)
      p.setXYZ(
        i,
        mix(p.getX(i), x - f.ox, smoothstep(y, 690.7, 722)),
        p.getY(i) - smoothstep(y, 729, 764) * (12.5 * nearLock + 5.7 * farLock),
        mix(p.getZ(i), z, fall)
      )
    }
    const gleam = fall * Math.max(0, sin(wave + 0.14)) ** 6
    const gain = 0.89 + 0.092 * cos(6 * direction) + 0.47 * gleam - 0.13 * smoothstep(y, 712, 764)
    c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain * 0.964, c.getZ(i) * gain + 0.073 * gleam)
  }
  g.computeVertexNormals()
  bind(g, face.slot, shoulder, (_, y) => smoothstep(f.oy - y, 694, 713) * 0.94)
}

export function eve(f, start, face) {
  // skinCage unshifts the joined surface; the old parts shift by one.
  figure(f, f.shapes[0], face)
  const parts = f.shapes.slice(start + 1)
  const first = parts.findIndex((g) => g.hasAttribute('joints'))
  handsAndFeet(f, parts.slice(0, first))
  for (const g of parts.slice(first)) {
    if (g.attributes.joints.getY(0) === 0) tresses(f, g, face)
    else complexion(g, face, g === parts[first])
  }

  face.voice = ['brush', 11, 0.135, 17, 1.14, 'silk']
  face.breathAt = 5.84
  const ribs = f.p(310, 734, 0)
  return ({ b }, t) => {
    const s = t % 13
    const bow = pulse(s, 1.22, 2.93, 5.65, 7.72)
    const inhale = pulse(s, 3.96, face.breathAt, 6.02, 8.48)
    const lift = inhale + 0.31 * pulse(s, 8.82, 10.26, 10.52, 12.88)
    const settle = pulse(s, 6.18, 7.34, 7.67, 8.82)
    pivot(
      b[shoulder],
      b[0],
      ribs,
      0.025 * bow - 0.008 * lift + 0.011 * settle,
      -0.019 * bow,
      0.029 * bow,
      -0.24 * lift,
      0.82 * lift - 0.31 * bow - 0.14 * settle,
      0.34 * lift
    )
    b[face.slot].premultiply(b[shoulder])
    // The eyes settle first. The lids follow the downward glance while a
    // separate, brief blink can still close the remaining slit.
    const gaze = pulse(s, 0.51, 1.58, 5.96, 7.18)
    const close = 0.27 + 0.54 * pulse(s, 0.89, 2.31, 5.88, 7.02)
    expression(
      b,
      face,
      Math.max(blink(t, 97.56), close),
      -0.21 - 0.38 * gaze,
      -0.48 - 0.57 * gaze - 0.07 * settle,
      0.14 * drift(t, 97.56, 9, 3.3) - 0.11 * bow,
      0.09 * (1 - bow),
      0.23 * inhale
    )
  }
}
