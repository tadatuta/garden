import { Color, MathUtils, Matrix4, Vector3 } from 'three'
import { color, fb, mix, TAU } from '../paint.js'
import { refine } from './anatomy.js'
import { expression } from './acting.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'

const { sin, cos, abs } = Math
const { smoothstep } = MathUtils
const spot = (x, y = 0) => Math.exp(-x * x - y * y)
const shoulder = 33

// Ease the four cut edges into the hands and feet before smoothing the limbs.
function sockets(f, p, count) {
  const anchors = [
    [f.p(272, 736, 22), [-4, -2, 4]],
    [f.p(329, 765, 11), [0, -1, 0]],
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
  reflected = color(0x958759)

// Soften the two diagonal seams where the upper arms join the chest.
// Work on the coarse mesh so the change follows the whole shoulder cap.
function shoulders(f, g) {
  const { position: p } = g.attributes
  const tris = g.index.array,
    caps = new Map()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    const r = Math.min(Math.hypot(x - 302, y - 715, z + 6), Math.hypot(x - 323, y - 715, z - 9))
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
  shoulders(f, g)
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
    const rib = spot((u - 6.6) / 4.76, (y - 721 + side * 0.055) / 4.94)
    const fold = spot((u - 6.8) / 4.05, (y - 725.4 + side * 0.055) / 2.1)
    const waist = spot((y - 734) / 6.8, u / 11)
    const belly = spot((y - 750) / 8.4, u / 9.5)
    const navel = spot((y - 743.1) / 1.54, side / 1.29)
    const relief =
      front *
      (0.54 * collar +
        0.49 * throat -
        0.52 * hollow +
        1.81 * rib -
        0.48 * fold -
        0.61 * waist +
        1.06 * belly -
        0.62 * navel)
    const slim = 0.087 * spot((y - 702) / 5, side / 8.2) * side
    const neck = 1 - smoothstep(y, 695.5, 704)
    const near = smoothstep(z, 4, 8) * smoothstep(x, 321, 325)
    const elbow = near * spot((y - 735) / 2.1, (x - 327) / 2.45)
    const arm = near * (0.49 * spot((y - 717) / 5.1) + 0.24 * spot((y - 744) / 5.64))
    const patella = spot((y - 798 - z * 0.27) / 3.4, (x - 307 - z * 0.42) / 3.1)
    const round = arm - 0.29 * elbow + 0.52 * patella
    p.setXYZ(
      i,
      p.getX(i) - sin(a) * relief - cos(a) * slim + round * n.getX(i),
      p.getY(i) + 3.12 * neck + round * n.getY(i),
      z + cos(a) * relief - sin(a) * slim + 2.87 * neck + round * n.getZ(i)
    )

    // Translucent earth beneath bone, pale ridges and reflected green at
    // the shadow edge. The same brushwork continues around the far side.
    const shade = spot((y - 701) / 4.2, u / 7.7) + 0.6 * spot((y - 719) / 8.7, (u - 13.5) / 3.3)
    const joints = spot((y - 737) / 6, (x - 330) / 4.6) + spot((y - 728) / 5, (x - 288) / 6)
    const knee = spot((y - 798 - z * 0.27) / 4.7, (x - 311 - z * 0.42) / 5.9)
    const stroke = 0.037 * fb(0.31 * x + 0.12 * z, 0.142 * y + 0.09 * z)
    dye
      .lerp(chalk, 0.12 + front * (0.31 * collar + 0.17 * throat + 0.25 * rib + 0.29 * belly))
      .lerp(earth, 0.29 * shade + front * (0.33 * hollow + 0.23 * fold + 0.54 * navel) + 0.16 * elbow)
      .lerp(rose, 0.22 * joints + 0.18 * knee + 0.15 * front * fold)
      .lerp(reflected, 0.15 * smoothstep(-depth, 3, 12))
      .multiplyScalar(1 + stroke + 0.046 * front * (rib + collar + throat) + 0.045 * knee + 0.051 * round)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  f.surface(g, 0.29)
  bind(g, 0, shoulder, (x, y) => (1 - smoothstep(f.oy - y, 714, 744)) * smoothstep(x + f.ox, 279, 304))
  const { joints } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const neck = 1 - smoothstep(f.oy - p.getY(i), 694, 705)
    if (neck) joints.setXYZ(i, shoulder, face.slot, Math.round(255 * neck))
  }
}

// Keep the clasp fixed at the carpus. The fingers hang below the sleeve.
function hands(f, parts) {
  const turn = (center, rotation) =>
    new Matrix4()
      .makeTranslation(...center)
      .multiply(rotation)
      .multiply(new Matrix4().makeTranslation(...center.map((v) => -v)))
  const held = turn(f.p(272, 736, 22), new Matrix4().makeRotationZ(3.17 - 2.1))
  const free = turn(
    f.p(329, 765, 11),
    new Matrix4().makeRotationAxis(new Vector3(cos(1.43), -sin(1.43), 0), 2.62)
  )
  for (const g of parts) {
    const { position: p, color: c } = g.attributes
    const hand = f.oy - p.getY(0) < 790 ? (p.getX(0) + f.ox < 285 ? held : free) : null
    if (hand) {
      g.applyMatrix4(hand)
      if (g.interior) g.interior.centre = new Vector3(...g.interior.centre).applyMatrix4(hand).toArray()
    }
    for (let i = 0; i < p.count; i++) {
      const y = f.oy - p.getY(i)
      if (hand === free) {
        const curl = smoothstep(y, 768, 778)
        p.setZ(i, p.getZ(i) - 0.53 * curl)
      } else if (hand === held) {
        const x = p.getX(i) + f.ox - 272
        const along = x * cos(2.1) + (y - 736) * sin(2.1)
        const across = -x * sin(2.1) + (y - 736) * cos(2.1)
        const bend = smoothstep(along, 5.7, 12.8)
        p.setXYZ(
          i,
          p.getX(i) + bend * (0.15 * across - 0.57),
          p.getY(i) + 0.29 * bend,
          p.getZ(i) - 1.93 * bend
        )
      }
      const shade =
        0.035 * spot((y - 738) / 4.9) - 0.05 * spot((y - 819) / 5.3) + 0.045 * spot((y - 765) / 1.8)
      c.setXYZ(i, c.getX(i) * (1 - shade), c.getY(i) * (1 - shade), c.getZ(i) * (1 - shade))
    }
    if (hand === free) bind(g, 0, shoulder, (_, y) => 0.29 * smoothstep(f.oy - y, 767, 778))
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
      const a = 3.1 * t - 0.28 + 0.042 * sin(wave)
      const ridge = Math.hypot(u, v) - 10.65 + 0.81 * cos(wave)
      const x = 313.5 - 2 * ends + (20.86 - 1.53 * ends + ridge) * cos(a)
      const z = -1 - 6 * t - (14.95 + 1.23 * ends + ridge) * sin(a)
      p.setXYZ(i, mix(p.getX(i), x - f.ox, smoothstep(y, 690.7, 722)), p.getY(i), mix(p.getZ(i), z, fall))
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
  hands(f, parts.slice(0, first))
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
    pivot(
      b[shoulder],
      b[0],
      ribs,
      0.025 * bow - 0.008 * lift,
      -0.019 * bow,
      0.029 * bow,
      -0.24 * lift,
      0.82 * lift - 0.31 * bow,
      0.34 * lift
    )
    b[face.slot].premultiply(b[shoulder])
    const gaze = pulse(s, 0.81, 1.63, 5.93, 6.88)
    const close = pulse(s, 1.64, 2.31, 5.88, 6.84)
    expression(
      b,
      face,
      Math.max(blink(t, 97.56), close, 0.17 * gaze),
      -0.21 - 0.38 * gaze,
      -0.42 - 0.46 * gaze,
      0.14 * drift(t, 97.56, 9, 3.3) - 0.11 * bow,
      0.09 * (1 - bow),
      0.23 * inhale
    )
  }
}
