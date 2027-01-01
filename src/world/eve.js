import { closeWrist } from './somaHand.js'
import { BufferAttribute, Color, MathUtils, Matrix4, Vector3 } from 'three'
import { color, fb, mix, TAU } from '../paint.js'
import { nativeDigitT } from './nativeHand.js'
import { refine } from './anatomy.js'
import { expression } from './acting.js'
import { softenLid } from './portrait.js'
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
function smoothSurface(f, g, gainAt, passes = 3) {
  const { position: p } = g.attributes
  const tris = g.index.array,
    caps = new Map()
  for (let i = 0; i < p.count; i++) {
    const gain = gainAt(p.getX(i) + f.ox, f.oy - p.getY(i), p.getZ(i))
    if (gain > 0) caps.set(i, { gain, ring: [], mean: new Vector3() })
  }
  for (let i = 0; i < tris.length; i += 3)
    for (let j = 0; j < 3; j++) caps.get(tris[i + j])?.ring.push(tris[i + ((j + 1) % 3)])
  const point = new Vector3()
  for (let pass = 0; pass < passes; pass++) {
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
  smoothSurface(f, g, (x, y, z) => {
    const r = Math.min(Math.hypot(x - 302, y - 715, z + 6), Math.hypot(x - 323, y - 715, z - 9))
    return 0.61 * (1 - smoothstep(r, 6, 12))
  })
  // Open the inside of the far shoulder and the narrow saddle where
  // the thighs meet. Fair the coarse bridge before adding the skin
  // relief so the creases lie on a single continuous surface.
  smoothSurface(
    f,
    g,
    (x, y, z) => {
      const shoulder = Math.hypot((x - 300) * 1.4, y - 718, z + 1)
      const hip = Math.hypot(x - 307, y - 768, z * 1.75)
      return 0.76 * Math.max(1 - smoothstep(shoulder, 6, 11), 1 - smoothstep(hip, 4, 9))
    },
    24
  )
  refine(g, (p, count) => sockets(f, p, count))
  const { position: p, color: c, normal: n } = g.attributes
  const skin = color(0xeedcb9)
  const dye = new Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    const nx = n.getX(i),
      ny = n.getY(i),
      nz = n.getZ(i)
    // Match the actual turn of the rings in sitter, from .58 at the
    // nape through .91 at the bust to 1.25 at the hip. Otherwise the
    // plane of the breast misses the sternum as it turns into profile.
    const twist = smoothstep(y, 686, 765)
    const axis = 313.6 - 5.6 * smoothstep(y, 709, 748) + smoothstep(y, 754, 759)
    const yaw = mix(0.58, 1.25, twist)
    const dx = x - axis
    const across = dx * cos(yaw) + z * sin(yaw)
    const forward = z * cos(yaw) - dx * sin(yaw)
    const width = abs(across)
    const torso = (1 - smoothstep(width, 10.7, 16.1)) * (1 - smoothstep(y, 770, 783))
    const front = torso * smoothstep(forward, 2.2, 8.6)
    const back = torso * smoothstep(-forward, 2.8, 9.0)
    const chest = smoothstep(y, 708, 716) * (1 - smoothstep(y, 730, 739))
    const collarY = 709.8 - 0.206 * width + 0.019 * width * width
    const collar = front * spot((width - 6) / 5.4, (y - collarY) / 2.34)
    const throat = front * spot((width - 2.3 + 0.23 * (y - 704)) / 1.53, (y - 702.8) / 5.3)
    const hollow = front * spot(width / 2.85, (y - 708.3) / 2.31)

    // The breast follows the low arc of the rib cage. The raised arm lifts
    // the far side. Let the upper edge run into the chest across a broad slope.
    const bustY = 722.6 + 0.21 * across
    const rib = front * chest * spot((width - 6.8) / 5.1, (y - bustY) / 8.6)
    const breast = front * spot((width - 6.7) / 4.8, (y - bustY) / (y < bustY ? 6.5 : 4.3))
    const underside =
      front * spot((width - 6.1) / 5.25, (y - bustY - 5.1 + 0.08 * (width - 6.1) ** 2) / 3.5)
    const areola = front * spot((width - 7.75) / 1.55, (y - bustY - 0.9) / 1.41)
    const outerFold = front * spot((width - 10.48 + (y - bustY) * 0.28) / 2.8, (y - bustY + 3) / 5.6)
    const sternum = front * spot(across / 2.8, (y - 719.4) / 7.5)
    const ribMargin = front * spot((width - 6.5) / 4.3, (y - 731.2 + 0.42 * width) / 3.6)

    const waist = spot((y - 737.8) / 7.4)
    const flank = torso * spot((width - 11.5) / 4.7, (y - 741.5) / 12.6)
    const abdomen = front * spot((y - 748.3) / 9.7, (across + 0.63) / 8.4)
    const lowerBelly = front * spot((y - 757.2) / 5.3, (across + 0.48) / 6.5)
    const navel = front * spot((y - 750.4) / 1.1, (across + 0.62) / 1.2)
    const iliac = front * spot((width - 9.4) / 3.38, (y - 750.7 - 0.15 * across) / 5.1)

    // The shoulder blades wrap around the cage. The opening between
    // them narrows down the back, above the sacrum and the loaded hips.
    const bladeY = y - 720.4 - 0.29 * across
    const shoulderBlade = back * spot((width - 7.0 + 0.28 * bladeY) / 3.76, bladeY / 7.0)
    const bladeEdge = back * spot((width - 3.8 + 0.19 * bladeY) / 2.45, (bladeY - 1.5) / 6.3)
    const lumbar = back * spot((width - 3.66) / 3.2, (y - 740.2) / 8.5)
    const spine = back * spot(width / 2.0, (y - 731.5) / 13.8)
    const sacrum = back * spot(width / 3.45, (y - 754) / 10.2)
    const glute = back * spot((width - 7.9) / 4.75, (y - 760.9 - 0.22 * across) / 9.8)
    // The knees bear unevenly. Curve each seat fold up toward the
    // outside of the femur, and return it to the inner thigh below
    // the pelvic arch. Keep the centre of the saddle continuous.
    const turn = y - 767.1 - 0.21 * across
    const cleft = back * spot(across / 2.22, (turn + 5.3) / 7.3)
    const dimple = back * spot((width - 4.36) / 1.78, (turn + 14.5) / 2.41)
    const crease = back * spot((width - 5.7) / 5.58, (turn + 0.043 * (width - 4.7) ** 2) / 2.2)
    const arch = front * spot(width / 9.65, (turn + 3.8 + 0.52 * width) / 1.91)
    const adductor = front * spot((width - 4.7) / 3.2, (turn - 1.24) / 6.8)
    const reliefDepth =
      0.57 * collar +
      0.37 * throat -
      0.44 * hollow +
      0.63 * rib +
      1.62 * breast +
      0.22 * areola +
      0.42 * outerFold -
      0.63 * underside +
      0.19 * sternum +
      0.38 * ribMargin +
      1.59 * abdomen +
      0.51 * lowerBelly -
      0.47 * navel +
      0.48 * iliac -
      1.41 * shoulderBlade +
      0.35 * bladeEdge -
      0.65 * lumbar +
      0.49 * spine +
      0.52 * sacrum -
      1.74 * glute +
      0.87 * cleft +
      0.68 * crease +
      0.29 * dimple -
      0.49 * arch +
      0.31 * adductor

    // Bring the narrow waist out of the turn in the ribs and carry the
    // widening pelvis around the femoral heads on both sides.
    const hips = torso * spot((y - 758.1) / 10.9)
    const edge = smoothstep(width, 4.6, 12.7) * Math.sign(across)
    const sidePush = edge * (2.47 * hips + 0.72 * torso * chest - 1.39 * torso * waist)
    const farContour = (1 - smoothstep(dx, -8.4, -2.9)) * (1 - smoothstep(abs(forward), 8, 15))
    const farRib = farContour * smoothstep(y, 716, 723) * 1.34 * spot((y - 728) / 7.9)
    const slim = 0.082 * spot((y - 702) / 5, across / 8.2) * across
    const neck = 1 - smoothstep(y, 695.5, 704)

    const nearArm = smoothstep(z, 3, 8) * smoothstep(x, 322, 326) * (1 - smoothstep(y, 754, 762))
    const farArm = (1 - smoothstep(x, 295, 302)) * smoothstep(x, 275, 282) * (1 - smoothstep(y, 737, 745))
    const nearDeltoid = nearArm * spot((y - 718.2) / 6.9, (x - 330.5) / 6.25)
    const farDeltoid = spot((x - 299) / 7.6, (y - 715.7) / 6.3) * (1 - smoothstep(z, -2, 4))
    const nearElbow = nearArm * spot((y - 736.7) / 3.7, (x - 330) / 4.7)
    const farElbow = farArm * spot((x - 289) / 4.7, (y - 728) / 3.7)
    const ulna = nearArm * spot((y - 747.2) / 8.8, (z - 8.3) / 3.9)
    const forearm = farArm * spot((y - 735.8 + 0.51 * (x - 272)) / 2.8) * smoothstep(nz, 0.07, 0.83)
    const elbowRelief = (nearElbow + farElbow) * mix(-0.28, 0.49, smoothstep(-nz, 0, 0.78))
    const armRelief = 0.44 * nearDeltoid + 0.57 * farDeltoid + elbowRelief + 0.47 * ulna + 0.31 * forearm
    const hangingArm = nearArm * spot((y - 733.3) / 15.3)
    // The anterior axillary fold is the broad turn of the pectoral
    // into the inside of the upper arm. Fill the cage's hollow there.
    const axilla = spot((x - 321.5) / 5.8, (y - 724.5) / 6.5) * smoothstep(z, 2.6, 9.4)

    const nearLeg = smoothstep(z, -4.5, -3.5)
    const kneeX = mix(307.1, 312.4, nearLeg)
    const kneeY = mix(795.8, 800, nearLeg)
    const kneeZ = mix(-7, 7, nearLeg)
    const legSide = z - kneeZ
    const hinge = y - kneeY
    const cap = spot((x - kneeX + 2.8) / 3.85, hinge / 4.55) * spot(legSide / 4.6)
    const tendon = spot((x - kneeX - 1.15) / 5.44, (hinge - 3) / 2.85) * spot(legSide / 2.3)
    const kneeFold = spot((x - kneeX - 6.6) / 3.82, (hinge + 1.5) / 2.65) * spot(legSide / 5.8)
    const thigh = spot((x - kneeX + 1.7) / 7.7, (hinge + 16.6) / 11.7)
    const calfAxis = kneeX + 6.2 + 1.82 * (hinge - 2)
    const calf = spot((x - calfAxis) / 7.7, (hinge - 7.0) / 6.5)
    const outerLeg = smoothstep((2 * nearLeg - 1) * legSide, -1.2, 4.0)
    const thighRelief = 0.85 * thigh * outerLeg
    const legRelief = 0.67 * cap + 0.36 * tendon - 0.52 * kneeFold + thighRelief + 0.54 * calf * outerLeg
    // The knees bear on the bank. Keep the relief on the upper calf and
    // outer sides, fading the offset before the ankle and bearing surface.
    const bearing = 1 - smoothstep(-ny, 0.12, 0.68)
    const round = armRelief + legRelief * bearing
    const split = smoothstep(y, 763, 784) * (1 - smoothstep(y, 807, 817))
    const turnLeg = 2 * smoothstep(z, -7, 6) - 1
    const separation = split * bearing * turnLeg
    const [footX, footY] = kneelingFoot(x, y, z)
    const taper = 2.14 * nearLeg * spot((x - 334) / 6.4, (y - 813) / 6.5)
    p.setXYZ(
      i,
      footX -
        f.ox -
        sin(yaw) * reliefDepth +
        cos(yaw) * (sidePush - slim) -
        farRib +
        round * nx +
        1.85 * separation -
        0.72 * hangingArm,
      f.oy - footY + 3.12 * neck + round * ny + taper,
      z +
        cos(yaw) * reliefDepth +
        sin(yaw) * (sidePush - slim) +
        2.87 * neck +
        round * nz +
        2.15 * axilla +
        1.66 * separation
    )

    // Keep broad, translucent transitions between warm joints, cool
    // flanks and ivory planes. Light and shadow come from the volume.
    const underArm = (nearElbow + farElbow) * smoothstep(-nz, 0.03, 0.84)
    const litLeg = nearLeg * smoothstep(nz, 0.08, 0.84)
    const litArm = hangingArm * smoothstep(nz, 0.1, 0.89)
    const castShadow = (flank + 0.6 * litLeg * thigh) * smoothstep(nx, 0.09, 0.76)
    const stroke = fb(0.21 * x + 0.11 * z, 0.071 * y - 0.04 * z)
    const fold = 0.19 * cleft + 0.13 * crease + 0.14 * arch + 0.08 * dimple
    dye
      .copy(skin)
      .lerp(
        chalk,
        0.08 +
          0.17 * rib +
          0.12 * sternum +
          0.19 * abdomen +
          0.13 * forearm +
          0.15 * litLeg * thigh +
          0.1 * litArm
      )
      .lerp(earth, fold + 0.12 * hollow + 0.19 * underside + 0.19 * navel + 0.12 * underArm)
      .lerp(
        rose,
        0.08 * (nearElbow + farElbow) + 0.052 * cap + 0.07 * breast + 0.31 * areola + 0.055 * glute
      )
      .lerp(ochre, 0.13 * lowerBelly + 0.11 * glute)
      .lerp(halfLight, 0.14 * flank + 0.15 * shoulderBlade + 0.11 * hips * smoothstep(-forward, 1, 8))
      .lerp(reflected, 0.13 * spine + 0.17 * kneeFold + 0.09 * sacrum + 0.17 * castShadow)
      .multiplyScalar(
        1 +
          0.042 * stroke +
          0.032 * collar +
          0.052 * breast -
          0.06 * outerFold +
          0.042 * glute +
          0.04 * iliac -
          0.049 * spine
      )
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  smoothSurface(
    f,
    g,
    (x, y, z) => 0.61 * (1 - smoothstep(Math.hypot(x - 315, y - 722, z - 13), 4.2, 8.3))
  )
}

function bindBody(f, g, face) {
  const { position: p } = g.attributes
  bind(g, 0, shoulder, (x, y) => (1 - smoothstep(f.oy - y, 714, 744)) * smoothstep(x + f.ox, 282, 304))
  const { joints } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const neck = 1 - smoothstep(f.oy - p.getY(i), 694, 705)
    if (neck) joints.setXYZ(i, shoulder, face.slot, Math.round(255 * neck))
  }
}

// Keep the clasp fixed at the carpus. The fingers hang below the sleeve.
function handsAndFeet(f, skin, parts) {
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
  const joins = [],
    removed = new Set()
  const light = color(0xfff9d4),
    umber = color(0xa26739),
    dye = new Color()
  const footOffset = new Vector3()
  for (const g of parts) {
    const { position: p, color: c } = g.attributes
    const hand = f.oy - p.getY(0) < 790 ? (p.getX(0) + f.ox < 285 ? held : free) : null
    const near = p.getZ(0) > -4
    const [ankleX, ankleY, ankleZ] = near ? [343, 820, 2] : [339, 816, -10]
    const [heelX, heelY] = kneelingFoot(ankleX, ankleY, ankleZ)
    if (hand) {
      if (g.interior) {
        removed.add(g)
        continue
      }
      g.applyMatrix4(hand)
    }
    const native = g.userData.nativeHand
    const digits = hand && (native ? native.index < 5 : p.count === 12 * (f.world.cpu ? 9 : 12))
    const clasped = hand === held
    const [wx, wy] = clasped ? heldWrist : freeWrist
    const angle = clasped ? heldAngle : freeAngle
    const axisX = cos(angle),
      axisY = sin(angle)
    const ring = native?.rim ?? (f.world.cpu ? 9 : 12)
    let fingerSide = 0,
      fingerStart = 0
    if (digits) {
      for (let i = 0; i < ring; i++) {
        const dx = p.getX(i) + f.ox - wx,
          dy = f.oy - p.getY(i) - wy
        fingerSide += (-dx * axisY + dy * axisX) / ring
        fingerStart += (dx * axisX + dy * axisY) / ring
      }
    }
    let knuckle = digits && fingerStart > 4.9
    // The source wrist and palm come first, then five contiguous
    // runs of vertices from the thumb through to the little finger.
    let member = -1,
      start = 0,
      next = native?.base
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + f.ox
      const y = f.oy - p.getY(i)
      const z = p.getZ(i)
      if (hand) {
        if (i === next) {
          member++
          start = next
          next += native.lengths[member]
          knuckle = member > 0
          fingerStart = 5.34
          fingerSide = (member - 2.5) * 1.61 * (clasped ? -1 : 1)
        }
        const along = (x - wx) * axisX + (y - wy) * axisY
        const across = -(x - wx) * axisY + (y - wy) * axisX
        const bend = smoothstep(along, 5.65, 12.8)
        const thumb = native?.lengths
          ? member === 0
            ? smoothstep(nativeDigitT(g, i - native.base, 0), 0, 0.84)
            : 0
          : smoothstep(across, 2.6, 4.55) *
            smoothstep(along, 2.9, 5.9) *
            (1 - smoothstep(along, 6.4, 8.3))
        const flex = knuckle ? smoothstep(along - fingerStart, 1.8, 6) : 0
        const tip = knuckle ? smoothstep(along - fingerStart, 3.7, 7) : 0
        const lift = (clasped ? 0.49 - 0.061 * fingerSide : -0.44 - 0.105 * fingerSide) * tip
        const spread = (clasped ? 0.03 : -0.024) * fingerSide * flex
        const curl = (clasped ? 1.09 - 0.31 * fingerSide : 0.69 + 0.24 * fingerSide) * flex
        const wristBend = smoothstep(along, 2.4, 9.4)
        // The held hand relaxes into the clasp. Only the distal joints
        // sweep towards the index finger. Keep the wrist planted.
        const folded = native?.lengths && clasped && knuckle ? flex : 0
        const oppose = native?.lengths && clasped ? thumb : 0
        p.setXYZ(
          i,
          p.getX(i) +
            1.08 * oppose -
            (0.88 - 0.17 * fingerSide) * folded -
            lift * axisX -
            spread * axisY +
            (clasped ? -3.05 * thumb : 1.12 * wristBend + 1.19 * bend - 0.79 * thumb),
          p.getY(i) + lift * axisY - spread * axisX - 0.42 * thumb - 0.69 * oppose + 0.31 * folded,
          z - curl + 0.42 * folded + 0.34 * oppose - (clasped ? 0.15 : 0.48) * wristBend
        )
        if (native?.lengths) {
          // Extend the held palm down and away from the grip, keeping
          // the thumb high. Let the two central fingertips converge.
          const t = member < 0 ? 0 : nativeDigitT(g, i - start, member)
          const reach = smoothstep(along, 1.28, 9.32)
          const close = member > 0 ? smoothstep(t, 0.17, 0.86) : 0
          const dx = clasped
            ? -2.44 * reach + 0.29 * fingerSide * close - 0.83 * thumb
            : 1.01 * reach - 0.44 * fingerSide * close - 0.97 * thumb
          const dy = clasped ? -2.61 * reach + 1.72 * thumb : -0.48 * reach - 0.49 * thumb
          p.setXYZ(i, p.getX(i) + dx, p.getY(i) + dy, p.getZ(i))
          const edge = smoothstep(clasped ? across : -across, 0, 3)
          const joint = spot((t - 0.48) / 0.058) + spot((t - 0.73) / 0.054)
          const glint = spot((t - 0.87) / 0.065)
          dye
            .fromBufferAttribute(c, i)
            .lerp(umber, 0.29 * edge + 0.41 * joint)
            .lerp(light, 0.43 + 0.55 * glint)
            .toArray(c.array, 3 * i)
        }
      } else {
        const [footX, footY] = kneelingFoot(x, y, z)
        const roll = smoothstep(y, ankleY - 0.5, ankleY + 6.6)
        const pitch = (near ? 0.32 : -0.45) * roll
        const tilt = (near ? -0.91 : 1.08) * roll
        // The forefeet follow the slope. They turn away from one
        // another in depth so the far toes clear the near ankle.
        const du = footX - heelX
        const dv = heelY - footY
        const rotatedY = du * sin(pitch) + dv * cos(pitch)
        footOffset.set(
          du * cos(pitch) - dv * sin(pitch),
          rotatedY * cos(tilt) - (z - ankleZ) * sin(tilt),
          rotatedY * sin(tilt) + (z - ankleZ) * cos(tilt)
        )
        p.setXYZ(i, heelX - f.ox + footOffset.x, f.oy - heelY + footOffset.y, ankleZ + footOffset.z)
      }
      const shade =
        0.035 * spot((y - 738) / 4.9) - 0.04 * spot((y - 819) / 5.3) + 0.045 * spot((y - 765) / 1.8)
      c.setXYZ(i, c.getX(i) * (0.985 - shade), c.getY(i) * (1.027 - shade), c.getZ(i) * (1.041 - shade))
    }
    g.computeVertexNormals()
    // The first two stations sit inside the original cuff. Join the
    // surviving rings to the forearm or shin on the same skin surface.
    const stations = hand ? 6 : 8
    if (
      (native?.index === 5 && native.sides === 18) ||
      (p.count === 18 * stations && g.index.count === 18 * 6 * (stations - 1))
    ) {
      const anchor = hand
        ? f.p(...(hand === held ? heldWrist : freeWrist))
        : p.getZ(0) < -4
          ? f.p(339, 817, -10)
          : f.p(343, 821, 2)
      joins.push({ g, anchor })
      removed.add(g)
    }
  }
  joinExtremities(f, skin, joins)
  f.shapes = f.shapes.filter((g) => !removed.has(g))
}

function joinExtremities(f, skin, joins) {
  const { position, color, joints } = skin.attributes
  const positions = Array.from(position.array),
    colors = Array.from(color.array),
    weights = Array.from(joints.array),
    faces = Array.from(skin.index.array)
  const edges = new Map()
  const stride = position.count
  for (let i = 0; i < faces.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = faces[i + j],
        b = faces[i + ((j + 1) % 3)]
      const key = Math.min(a, b) * stride + Math.max(a, b)
      if (edges.has(key)) edges.delete(key)
      else edges.set(key, [a, b])
    }
  }
  const boundary = new Map(edges.values())
  const cuffs = []
  const point = new Vector3()
  while (boundary.size) {
    const first = boundary.keys().next().value
    const ids = []
    const center = new Vector3()
    let i = first
    while (boundary.has(i)) {
      ids.push(i)
      center.add(point.fromBufferAttribute(position, i))
      const next = boundary.get(i)
      boundary.delete(i)
      i = next
    }
    if (i === first) cuffs.push({ ids, center: center.divideScalar(ids.length) })
  }
  const root = new Vector3()
  const ankles = []
  for (const { g, anchor } of joins) {
    const native = g.userData.nativeHand
    const sides = native?.rim ?? 18
    const first = native ? 0 : 2 * sides
    const winding = native?.side ?? 1
    root.fromArray(anchor)
    const cuff = cuffs.find(({ center }) => center.distanceToSquared(root) < 56)
    if (cuff.center.y < 35) ankles.push(cuff.center)
    const { position: p, color: c } = g.attributes
    const n = cuff.ids.length
    let offset = 0,
      best = Infinity
    for (let k = 0; k < sides; k++) {
      let sum = 0
      for (let j = 0; j < n; j++) {
        root.fromBufferAttribute(position, cuff.ids[j])
        const index = first + ((k - winding * Math.round((sides * j) / n) + sides) % sides)
        sum += root.distanceToSquared(point.fromBufferAttribute(p, index))
      }
      if (sum < best) {
        offset = k
        best = sum
      }
    }
    const start = positions.length / 3 - first
    for (let j = first; j < p.count; j++) {
      positions.push(p.getX(j), p.getY(j), p.getZ(j))
      colors.push(c.getX(j), c.getY(j), c.getZ(j))
      weights.push(0, 0, 0)
    }
    for (let j = first * 6; j < g.index.count; j++) faces.push(start + g.index.array[j])
    const ring = (j) => start + first + ((offset - winding * (j % sides) + sides) % sides)
    let a = 0,
      b = 0
    while (a < n || b < sides) {
      const start = cuff.ids[a % n],
        end = ring(b)
      if (b === sides || (a < n && (a + 0.5) / n < (b + 0.5) / sides)) {
        faces.push(cuff.ids[(a + 1) % n], start, end)
        a++
      } else {
        faces.push(start, end, ring(b + 1))
        b++
      }
    }
  }

  skin.setIndex(faces)
  skin.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  skin.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  skin.setAttribute('joints', new BufferAttribute(new Uint8Array(weights), 3))
  skin.setAttribute('wind', new BufferAttribute(new Float32Array(positions.length / 3), 1))
  skin.deleteAttribute('normal')
  smoothSurface(f, skin, (x, y, z) => {
    const r = Math.min(...ankles.map((o) => Math.hypot(x - f.ox - o.x, f.oy - y - o.y, z - o.z)))
    return 0.55 * (1 - smoothstep(r, 3.2, 6.0))
  })
  if (joins.some(({ g }) => g.userData.nativeHand?.lengths)) fairHands(f, skin)
  skin.computeVertexNormals()
  f.surface(skin, 0.18)
}

function fairHands(f, skin) {
  smoothSurface(
    f,
    skin,
    (x, y, z) => {
      const r = Math.min(Math.hypot(x - 272, y - 736, z - 22), Math.hypot(x - 329, y - 765, z - 11))
      return 0.7 * (1 - smoothstep(r, 2.8, 5.4))
    },
    5
  )
  // Ease the thenar eminence into the extended thumb on both hands.
  const palm = skin.attributes.position
  smoothSurface(
    f,
    skin,
    (x, y) =>
      0.41 * spot((x - 266.3) / 2.84, (y - 739) / 2.74) +
      0.44 * spot((x - 326.98) / 2.24, (y - 771) / 2.5),
    4
  )
  // Restore volume along the thumb pad after smoothing the web.
  for (let i = 0; i < palm.count; i++) {
    const x = palm.getX(i) + f.ox,
      y = f.oy - palm.getY(i),
      z = palm.getZ(i)
    if (x > 321 && y > 746 && y < 798 && z > 3) {
      // Set the free wrist higher, blending into the forearm.
      const lift =
        3.73 *
        smoothstep(y, 746, 767) *
        (1 - smoothstep(y, 786, 798)) *
        smoothstep(x, 321, 323) *
        smoothstep(z, 3, 5)
      const web = spot((x - 326.94) / 1.49, (y - 770.19) / 2.29)
      const shifted = y - lift - (770.11 - y) * web * 0.84
      const base = spot((x - 327.31) / 1.24, (shifted - 765.41) / 2.67)
      const pad = 0.79 + 0.65 * Math.tanh((shifted - 764.83) / 0.39)
      palm.setY(i, f.oy - shifted - base * pad)
      palm.setZ(i, z + (z - 10.96) * web * 0.47)
    }
    if (x < 258 || x > 275 || y < 734 || y > 752 || z < 17) continue
    // Carry the first metacarpal out with the palm, leaving the
    // wrist in the clasp. Let the fingers settle under the heel
    // of the hand. The thumb tip moves less than its base.
    const reach =
      smoothstep(y, 737.1, 741.9) *
      (1 - smoothstep(y, 749, 752)) *
      smoothstep(x, 258, 265) *
      (1 - smoothstep(x, 271.4, 275))
    const pad = spot((x - 267.55) / 1.59, (y - 738.61) / 2.22)
    const spread = Math.tanh((y - 738.26) / 0.54)
    palm.setX(i, palm.getX(i) - 1.14 * reach - 0.77 * pad)
    palm.setY(i, f.oy - y - (0.1 + 1.45 * spread) * pad - 0.28 * reach)
    palm.setZ(i, z + (z - 22.12) * pad * 0.35)
  }
  // Round off the saddle between the thumb and the index metacarpal.
  smoothSurface(f, skin, (x, y) => 0.78 * spot((x - 266.6) / 1.72, (y - 738.5) / 2.54), 9)
  for (let i = 0; i < palm.count; i++) {
    const x = palm.getX(i) + f.ox,
      y = f.oy - palm.getY(i)
    if (x < 260 || x > 270 || y < 736 || y > 743) continue
    const heel = spot((x - 266.52) / 1.58, (y - 738.75) / 1.85)
    const across = Math.tanh((y - 738.92 - (x - 266.52) * 0.39) / 0.44)
    palm.setXY(i, palm.getX(i) - 0.53 * heel * across, palm.getY(i) + heel * (0.66 - 0.94 * across))
  }
}

function complexion(g, face, base, forged) {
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
    const lowerLid = front * spot((u - 0.26) / 0.138, (y + 0.071 - 0.15 * (u - 0.26)) / 0.039)
    const wing = front * spot((u - 0.105) / 0.051, (y + 0.242) / 0.078)
    const lipPlane = front * spot(x / 0.163, (y + 0.49) / 0.061)
    const jaw = spot((z - 0.19) / 0.32, (y + 0.543) / 0.199)
    // A light forehead, fine straight bridge and nearly level mouth.
    local.x *= 1 - 0.032 * chin + 0.049 * jaw
    if (forged) {
      // Follow the taper from the far cheek into the small chin and
      // hold the corners of the downturned mouth against the muzzle.
      const nose = front * spot(x / 0.188, (y + 0.193) / 0.195)
      const orbit = front * spot((u - 0.27) / 0.21, (y - 0.035) / 0.141)
      local.x *= 1 - 0.105 * smoothstep(-y, 0.36, 0.85) - 0.26 * nose + 0.112 * orbit
      local.y -= 0.027 * orbit + 0.03 * nose
      local.z -= 0.036 * nose + 0.016 * lipPlane
      local.y -= 0.014 * front * spot((u - 0.15) / 0.067, (y + 0.5) / 0.068)
    }
    local.y -= 0.017 * front * spot((u - 0.164) / 0.063, (y + 0.49) / 0.074)
    local.z +=
      0.028 * cheek +
      0.022 * lipPlane +
      0.012 * wing +
      0.016 * bridge +
      0.015 * front * spot(y / 0.4, x / 0.19)
    local.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, local.x, local.y, local.z)
    if (base || lids) {
      dye
        .fromBufferAttribute(c, i)
        .lerp(chalk, 0.21 * front * spot((y - 0.4) / 0.23, x / 0.44) + 0.098 * bridge)
        .lerp(rose, 0.19 * cheek)
        .lerp(earth, 0.14 * brow + 0.071 * chin)
        .multiplyScalar(
          1 +
            0.09 * lowerLid -
            0.09 * wing -
            0.046 * jaw +
            0.026 * fb(12 * x, 5.3 * y) -
            0.047 * front * spot((u - 0.55) / 0.081, (y - 0.1) / 0.53)
        )
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
  }
  if (base) g.computeVertexNormals()
  if (forged && lids) softenLid(g, face)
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
    if (!f.classic) {
      const ochre = 0.073 + 0.049 * (1 - fall)
      c.setXYZ(i, c.getX(i) * 0.95, c.getY(i) * 0.96, c.getZ(i) + ochre * gain)
    }
  }
  g.computeVertexNormals()
  bind(g, face.slot, shoulder, (_, y) => smoothstep(f.oy - y, 694, 713) * 0.94)
}

export function eve(f, start, face) {
  // skinCage unshifts the joined surface; the old parts shift by one.
  if (!f.shapes[0].userData.somaBody) figure(f, f.shapes[0], face)
  bindBody(f, f.shapes[0], face)
  if (!f.classic) face.eyeline = 0.026
  const parts = f.shapes.slice(start + 1)
  const first = parts.findIndex((g) => g.hasAttribute('joints'))
  if (f.classic) handsAndFeet(f, f.shapes[0], parts.slice(0, first))
  else
    for (const g of parts.slice(0, first)) {
      const wrists = f.shapes[0].userData.somaBody?.wrists
      if (wrists && g.userData.nativeHand?.lengths)
        closeWrist(g, f.shapes[0], wrists[Number(g.userData.nativeHand.side < 0)])
    }
  for (const g of parts.slice(first)) {
    if (g.attributes.joints.getY(0) === 0) tresses(f, g, face)
    else complexion(g, face, g === parts[first], !f.classic)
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
    const reply = pulse(s, 6.76, 7.2, 7.89, 8.34)
    const close = 0.7 + 0.26 * pulse(s, 0.89, 2.31, 5.88, 7.02) - 0.32 * reply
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
