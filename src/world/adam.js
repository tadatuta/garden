import { closeWrist } from './somaHand.js'
import { refine } from './anatomy.js'
import * as T from 'three'
import { color, fb } from '../paint.js'
import { expression } from './acting.js'
import { softenLid } from './portrait.js'
import { bind, blink, drift, pivot, pulse } from './rig.js'
import { join } from './sculpt.js'

const { smoothstep: ramp } = T.MathUtils
const { sin, cos, abs } = Math
const bell = (x, y = 0) => Math.exp(-x * x - y * y)
const chest = 32
const chalk = color(0xfff5d9),
  madder = color(0xc68165),
  umber = color(0x786041),
  terreVerte = color(0x858664),
  ochre = color(0xc8a871)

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
    (y) => 0.72 * (1 - ramp(f.oy - y, 744, 753)) + 0.5 * bell((f.oy - y - 788) / 6.5)
  )
  const { position: p, normal: n, color: c } = g.attributes
  const glaze = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = f.ox + p.getX(i),
      y = f.oy - p.getY(i),
      z = p.getZ(i)

    const nx = n.getX(i),
      ny = n.getY(i),
      nz = n.getZ(i)
    // Follow the changing cross section from the raised neck to the
    // pelvis, which lies farther forward and turns toward the thighs.
    const turn = 0.76 + (y - 740) * 0.0104,
      dx = x - (135.74 + 0.194 * (y - 740) + 1.7 * ramp(y, 767, 786)),
      u = dx * cos(turn) - z * sin(turn),
      side = abs(u),
      depth = dx * sin(turn) + z * cos(turn),
      h = y - 0.077 * u,
      brace = ramp(-u, 1, 13),
      front = ramp(depth, 0.9, 7.7) * (1 - ramp(side, 13, 18)),
      back = ramp(-depth, 0.6, 8) * (1 - ramp(side, 13, 18)),
      thorax = (1 - ramp(h, 770, 787)) * (1 - ramp(abs(depth), 13, 18))

    // The clavicle and the upper chest feed into the loaded shoulder.
    // Let their volumes overlap through the axillary fold.
    const collarLine = h - 740.2 + 3.5 * sin(0.111 * side) + 0.8 * brace,
      collar = bell(collarLine / 1.87, (side - 7.9) / 8.2),
      collarShadow = bell((collarLine + 2.21) / 2.85, (side - 7.2) / 7.9),
      hollow = bell((h - 738.45) / 1.82, side / 2.26),
      tendon = bell((h - 732.23) / 5.24, (side - 1.6 - 0.32 * (736 - h)) / 1.36),
      chestPlane = bell((side - 5.8) / 7.3, (h - 747.9 + 0.9 * brace) / 7.12),
      lowerChest = bell((side - 8.1) / 6.5, (h - 754.1 + 0.28 * side + 1.1 * brace) / 3.37),
      fold = bell((side - 13) / 5.8, (h - 750.7 + 1.48 * brace) / 4.1),
      breastbone = bell(side / 2.38, (h - 747.1) / 7.92),
      ribs = h - 756.7 - 0.57 * side,
      ribCage = bell((side - 8.5) / 6.92, (ribs + 1.9) / 5.34),
      costalMargin = bell((side - 6.1) / 5.7, ribs / 2.54),
      solarPlexus = bell(side / 3.1, (h - 759.8) / 4.08),
      abdominalWall = bell((side - 3.1) / 6.18, (h - 767.2) / 11.1),
      midline = bell(side / 1.92, (h - 766.22) / 7.82),
      oblique = bell((side - 11.8 + 0.2 * (h - 769)) / 4.01, (h - 770) / 10.67),
      belly = bell((u - 0.81) / 8.03, (h - 778.9) / 6.37),
      navel = bell((u - 0.43) / 1.16, (h - 774.1 + 0.16 * u) / 1.63),
      navelLip = bell((u - 0.28) / 1.6, (h - 775.58 + 0.16 * u) / 1.14),
      nipple = bell((side - 8.6 + 0.34 * brace) / 1.13, (h - 750.87 + 1.48 * brace) / 1.36),
      blade = bell((side - 7.7 - 0.25 * (h - 744) - 0.7 * brace) / 5.15, (h - 747.4 + 2.1 * brace) / 8.5),
      bladeEdge = bell((side - 4.4 - 0.25 * (h - 747)) / 2.23, (h - 751.6 + 0.8 * brace) / 6.7),
      spine = bell(side / 1.94, (h - 754.8) / 17),
      erectors = bell((side - 3.66) / 3.24, (h - 763) / 12.1),
      waist = bell((side - 11.5) / 6.6, (h - 761.5) / 11.1),
      axilla = bell((side - 13.9) / 3.9, (h - 749.6 + 1.35 * brace) / 5.5) * bell(depth / 6.24)
    // The arm planted on the slope bears the weight. Follow the
    // pectoral border from the sternum toward that shoulder and
    // soften it on the side of the hand resting on the thigh.
    const strain = front * thorax * (1 - ramp(side, 12, 17))
    const pecBorder = strain * bell((side - 8.24) / 6.43, (h - 754.2 + 0.32 * side + 1.55 * brace) / 1.55)
    const chestRelief =
      0.7 * collar -
      0.21 * collarShadow -
      0.49 * hollow +
      0.36 * tendon +
      0.79 * chestPlane -
      0.29 * lowerChest +
      0.93 * fold +
      0.045 * breastbone +
      1.07 * ribCage +
      0.29 * costalMargin -
      0.39 * solarPlexus +
      0.29 * abdominalWall -
      0.25 * midline +
      0.35 * belly -
      0.86 * navel +
      0.23 * navelLip
    const backRelief = 1.07 * blade + 0.29 * bladeEdge - 0.33 * spine + 0.72 * erectors - 0.83 * waist
    let relief = thorax * (front * chestRelief + back * backRelief - 0.62 * axilla),
      light =
        front *
          thorax *
          (0.061 * collar -
            0.05 * collarShadow -
            0.09 * hollow +
            0.032 * tendon +
            0.063 * chestPlane -
            0.028 * lowerChest +
            0.038 * costalMargin -
            0.033 * solarPlexus -
            0.021 * midline +
            0.027 * belly -
            0.12 * navel +
            0.041 * navelLip) +
        back * thorax * (0.034 * blade - 0.043 * spine + 0.025 * erectors) -
        0.085 * axilla,
      rose = front * (0.18 * lowerChest + 0.36 * navel + 0.76 * nipple),
      shade = front * (0.07 * solarPlexus + 0.075 * navel + 0.084 * nipple) + 0.12 * axilla,
      gold = front * thorax * (0.2 * collarShadow + 0.24 * costalMargin)

    relief += strain * (0.21 * nipple - 0.24 * breastbone) - 0.36 * pecBorder
    shade += 0.089 * pecBorder + 0.044 * thorax * front * breastbone
    light += strain * 0.044 * chestPlane + back * thorax * 0.038 * bladeEdge - 0.046 * pecBorder

    const near = z > 0,
      armX = near ? 121 + 0.052 * (y - 754) : 152 + 0.19 * (y - 754) + 0.86 * Math.max(0, y - 768),
      armZ = near
        ? 11.4 + 1.6 * ramp(y, 742, 767)
        : -11.5 - 5 * bell((y - 760) / 14) + 7.8 * ramp(y, 769, 785),
      ax = x - armX,
      az = z - armZ,
      arm = (1 - ramp(Math.hypot(ax, az), 5.55, 7.9)) * (1 - ramp(y, near ? 801 : 777, near ? 808 : 783)),
      anterior = 0.63 * ax + 0.777 * az,
      medial = (near ? 1 : -1) * (0.777 * ax - 0.63 * az)
    const deltoid = bell((y - 744) / 7.04, (anterior + 0.5) / 5.3),
      pointOfShoulder = bell((y - (near ? 739.6 : 742)) / 3.24, (medial + 2.6) / 3.6),
      biceps = bell((y - 754.8) / 8.12, (anterior - 3.2) / 3.15),
      triceps = bell((y - 755.7) / 8.19, (anterior + 3.67) / 3.7),
      olecranon = bell((y - 767.8) / 2.6, (anterior + 3.2) / 2.6),
      elbowFold = bell((y - 768.8 - 0.35 * medial) / 2.4, (anterior - 3.6) / 2.7),
      extensor = bell((y - 779.1) / 7.8, (medial + 0.15 * (y - 776) + 2.36) / 3.05),
      lowerForearm = bell((y - 792.5) / 8.9, (medial - 0.2 * (y - 788) - 1.64) / 2.75),
      wristTendon = bell((y - 799) / 7.7, (ax - 0.22 + 0.05 * (y - 798)) / 0.92) * ramp(nz, 0.27, 0.8)
    relief +=
      arm *
      (0.54 * deltoid +
        0.26 * pointOfShoulder +
        0.27 * biceps +
        0.4 * triceps +
        (near ? 0.24 : 0.53) * olecranon -
        0.29 * elbowFold +
        0.61 * extensor +
        0.24 * lowerForearm +
        0.24 * wristTendon)
    light +=
      arm *
      (0.046 * pointOfShoulder +
        0.034 * deltoid +
        0.029 * extensor -
        0.052 * elbowFold +
        0.04 * wristTendon)
    rose += arm * (0.32 * pointOfShoulder + 0.41 * olecranon + 0.27 * elbowFold)
    gold += arm * (0.31 * triceps + 0.22 * lowerForearm)

    // The compressed abdomen turns into the lap at the top of the
    // femur. Behind it, the sacrum fans out into the seated hip.
    const seat = ramp(y, 764, 776) * (1 - ramp(y, 792, 801)) * (1 - arm),
      rear = seat * ramp(-depth, 0.5, 7.7),
      glute = rear * bell((side - 7.9) / 6.55, (h - 787.1 + 0.62 * brace) / 7.2),
      sacrum = rear * bell(side / 4.16, (h - 780.7) / 6.1),
      cleft = rear * bell(side / 2.2, (h - 790.1) / 5.7),
      crest = seat * bell((side - 12.7) / 3.61, (h - 777.3 - 1.2 * brace) / 5.13),
      lap = seat * ramp(depth, 3, 10) * (1 - ramp(depth, 19, 26)),
      crease = y - 789.4 - 0.37 * (x - 151) - 0.018 * (x - 151) ** 2 + 0.112 * z,
      tuck = lap * bell((x - 151.9) / 8.18, crease / 1.84),
      roll = lap * bell((x - 147.3) / 8.73, (crease + 3.33) / 4.23)
    relief +=
      1.85 * glute -
      0.46 * sacrum -
      0.71 * cleft +
      0.7 * crest +
      0.43 * roll -
      0.94 * tuck +
      0.51 * thorax * oblique
    light += 0.037 * glute + 0.037 * crest + 0.027 * roll - 0.064 * tuck
    rose += 0.42 * glute + 0.33 * crest + 0.4 * tuck
    shade += 0.17 * tuck + 0.16 * cleft
    gold += 0.35 * tuck + 0.16 * crest

    // The seated pelvis turns forward over the supporting thigh.
    // Carry the fold out from the sacrum without displacing the
    // contact patch on the slope or pulling the far hand with it.
    const seatLine = h - 792.8 + 0.27 * brace + 0.055 * (side - 5.2) ** 2
    const foldBack = rear * bell((side - 6.57) / 5.72, seatLine / 2.24)
    const dimple = rear * bell((side - 4.29) / 1.91, (h - 779.7) / 2.56)
    const bearing = ramp(ny, -0.87, -0.17)
    const hollowHip = seat * bell((side - 14.7) / 2.8, (h - 785.8) / 3.32) * bell(depth / 7.0)
    const inner = lap * bell((h - 786.1 + 0.48 * side) / 1.99, (side - 5.66) / 5.16)
    const lowerWall = lap * bell(side / 4.71, (h - 784.9) / 4.93)
    relief +=
      bearing *
      (0.47 * glute -
        0.69 * foldBack -
        0.34 * dimple -
        0.37 * cleft -
        0.41 * hollowHip -
        0.44 * inner +
        0.43 * lowerWall)
    rose += 0.24 * foldBack + 0.21 * inner + 0.12 * lowerWall
    shade += 0.097 * foldBack + 0.072 * dimple + 0.066 * hollowHip + 0.081 * inner
    light += 0.043 * glute - 0.062 * cleft - 0.034 * inner + 0.027 * lowerWall

    // Separate the axes of the two legs where the knees overlap in the
    // panel. Displace the sides and top while the underside bears weight.
    let spread = 0
    if (x > 152) {
      const dy = y - (near ? 807 : 803),
        along = 0.802 * (x - 184) + 0.597 * dy,
        above = 0.597 * (x - 184) - 0.802 * dy,
        zAxis = (near ? 7 : -7) + 3 * ramp(x, 184, 213),
        outside = (z - zAxis) * (near ? 1 : -1),
        exposed = ramp(ny, -0.62, -0.05) * ramp(Math.hypot(x - 175, y - 787, z + 4), 7.8, 13),
        leg = ramp(x, 152, 164) * (1 - ramp(x, 202, 212)) * (1 - ramp(above, 8.1, 12.3)) * (1 - arm),
        vastus = bell((along + 19) / 14, (above - 4.2 + 0.19 * outside) / 4.88),
        lateral = bell((along + 19) / 15.79, (outside - 6.2 + 0.06 * (along + 19)) / 3.8),
        medialThigh = bell((along + 7.7) / 7.13, (outside + 3.56) / 2.97) * ramp(above, 1.45, 5.6),
        patella =
          bell((along + 0.14 + 0.28 * outside) / 3.81, (outside + 0.81) / 3.8) * ramp(above, 1.7, 5.1),
        kneeBack = bell((along - 1.1) / 3.71, (above + 4.77) / 2.58),
        kneeSide = bell((along - 2.7) / 2.75, (outside - 4.6) / 3.5) * ramp(above, -1.8, 4),
        widestCalf = 11.7 - 0.67 * outside,
        calf = bell((along - widestCalf) / 8.8, (above + 3.1) / 4.66),
        tibia = bell((along - 15.2) / 11.25, (above - 3.93) / 2.15) * bell((outside - 0.27) / 3.64),
        calfHollow = bell((along - 23.2) / 6.8, (above + 2.6) / 3.89),
        splay = leg * lateral * ramp(outside, 3.4, 7.6) * (1 - ramp(ny, 0.3, 0.85))
      spread = (1.09 * splay + 0.69 * leg * exposed * (patella + kneeSide)) * (near ? 1 : -1)
      relief +=
        leg *
          exposed *
          (0.78 * vastus +
            0.42 * medialThigh +
            0.83 * patella -
            0.29 * kneeSide -
            0.31 * kneeBack +
            1.02 * calf +
            0.4 * tibia -
            0.44 * calfHollow) -
        0.3 * leg * vastus * ramp(ny, 0.3, 0.9)
      light += leg * (0.04 * vastus + 0.057 * patella - 0.047 * kneeBack + 0.039 * tibia)
      rose += leg * (0.66 * patella + 0.36 * kneeBack + 0.25 * bell(along / 5.4))
      shade += leg * (0.12 * bell((outside + 5.6) / 3, (along + 16) / 18) + 0.089 * kneeBack)
      gold += leg * (0.31 * calfHollow + 0.28 * kneeSide + 0.3 * lateral)
    }
    const neck = 1 - ramp(y, 728, 738),
      fall = 1.26 * bell((u - 7.1) / 6.5, (y - 735.1) / 3.9),
      loadedShoulder = near ? 0.48 * arm * pointOfShoulder : 0,
      armLine = near ? 0.68 * arm * bell((y - 763.6) / 7.5) : 0
    p.setXYZ(
      i,
      p.getX(i) + nx * relief + armLine - 0.26 * neck * dx,
      p.getY(i) + ny * relief + loadedShoulder - fall,
      z + nz * relief + spread + neck * (1.62 - 0.27 * z)
    )

    // Broad translucent washes follow the length of the limb or flank.
    // Leave the sharper warm notes for the joints and creases.
    const washX = x * 0.15 + z * 0.19,
      washY = y * 0.072 - z * 0.064,
      scumble = 0.75 * fb(washX, washY) + 0.25 * fb(washX * 1.82 + 8.74, washY * 1.05),
      cool = 0.49 * (1 - ny) + 0.32 * back + axilla + 0.54 * front * collarShadow,
      lit = ramp(0.68 * nz + 0.65 * ny - 0.29 * nx, 0.18, 0.94),
      thickness = 1 + 0.21 * scumble
    glaze
      .setRGB(c.getX(i), c.getY(i) * (1.014 + 0.013 * lit), c.getZ(i) * (1.138 + 0.06 * cool))
      .lerp(terreVerte, 0.11 * cool)
      .lerp(chalk, (0.1 + 0.28 * lit) * thickness)
      .lerp(ochre, 0.14 * gold * thickness)
      .lerp(madder, 0.121 * rose * thickness)
      .lerp(umber, shade * thickness)
      .multiplyScalar(1 + light + 0.026 * scumble)
    c.setXYZ(i, glaze.r, glaze.g, glaze.b)
  }
  g.computeVertexNormals()
  g.boundingBox = null
  f.surface(g, 0.22)
}

function bindBody(f, g, face) {
  const { position: p } = g.attributes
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
  const forged = f.shapes[0].userData.somaBody
  const start = f.ox + p.getX(0),
    foot = start > 200,
    support = start < 137,
    wrist = support ? f.p(122, 809, 13) : f.p(172, 784, -4),
    angle = support ? 2.54 : 0.86,
    ax = cos(angle),
    ay = sin(angle),
    side = p.getZ(0) > 4 ? 1 : -1
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    let flush, light, earth
    if (foot) {
      const at = f.ox + x,
        centre = 4 + 6.9 * side,
        heel = ramp(217 - at, 0, 5),
        across = (z - centre) * side,
        pad = bell((at - 216.8) / 2.88, across / 3.41),
        sole = ramp(f.oy - y, 829 + 2 * side, 833 + 2 * side),
        instep = bell((at - 221.1) / 2.23, across / 2.36) * (1 - sole),
        arch = bell((at - 220.2) / 2.31, (across + 2.75) / 1.8) * sole,
        tendons = bell((at - 225) / 3.88) * (1 - sole) * (0.5 + 0.5 * cos(3.2 * across))
      p.setXYZ(
        i,
        x + 0.6 * heel,
        y +
          (f.oy - 830.4 - 2 * side - y) * 0.34 * heel -
          0.69 * pad * sole +
          0.43 * instep +
          0.62 * arch +
          0.15 * tendons,
        z + (centre - z) * 0.31 * heel + (z - centre) * 0.11 * pad
      )
      flush = 0.23 * heel + 0.48 * ramp(f.ox + x, 224, 230)
      light = 0.045 * instep + 0.035 * tendons
      earth = 0.66 * sole + 0.34 * arch
    } else {
      const u = (x - wrist[0]) * ax - (y - wrist[1]) * ay,
        v = (support ? 1 : -1) * ((x - wrist[0]) * ay + (y - wrist[1]) * ax),
        h = z - wrist[2],
        knuckle = bell((u - 5.72) / 1.38),
        fold = ramp(u, 3, 12),
        seat = g.interior ? 0 : ramp(-u, 0.39, 2.02),
        pad = support ? bell((u - 2.45) / 2.36, v / 3.16) : 0,
        carpus = g.interior ? 0.1 + 0.26 * bell(u / 1.32) : 0,
        thumb = ramp(-v, 3.25, 5.1) * (1 - ramp(u, 6.1, 8.3)),
        // Roll the far hand onto its ulnar edge. Preserve the width
        // across the planted knuckles while turning the other palm.
        roll = forged && !support ? ramp(u, 0.1, 4.84) : 0,
        across =
          v * (1 - (forged ? 0.24 : support ? 0.36 : 0.32) * fold - 0.49 * seat + 0.21 * pad - carpus) -
          (support && !forged ? 0.8 * thumb : 0),
        run =
          u * (1 - 0.5 * seat - carpus * ramp(-u, 0.1, 1.8)) -
          (support && !forged ? 0.23 * fold + 0.48 * thumb : 0),
        weight = support ? 0 : ramp(u, 0, 6),
        tendon =
          bell((u - 3.1) / 3.6) * ramp(h, 0.34, 1.47) * (0.5 + 0.5 * cos(3.22 * (v - 0.04 * u * v)))
      // Restore the pad across the web after the shared hand has
      // relaxed. Keep the nail and the wrist ring in the same place.
      const padAxis = 0.75 * (u - v)
      const web = forged ? bell((padAxis - 5.64) / 1.95, (u + v) / 2.05) : 0
      const breadth = 0.55 * (u + v - 0.1) * web
      const rotation = 1.86 * roll
      const span = (across + breadth) * cos(rotation) + h * (1 + 0.42 * web) * sin(rotation)
      p.setXYZ(
        i,
        wrist[0] + ax * (run + breadth) - ay * span - weight * (0.48 * fold + 0.18 * h),
        wrist[1] - ay * (run + breadth) - ax * span - weight * (1.56 * fold + 0.51 * thumb),
        wrist[2] +
          h * cos(rotation) * (1 - 0.48 * seat - 0.22 * pad - carpus + 0.42 * web) +
          0.15 * knuckle -
          (forged ? sin(rotation) : weight * 0.54) * (across + breadth) -
          weight * 0.78 * fold +
          0.14 * tendon
      )
      flush = 0.33 * knuckle + 0.41 * fold
      light = 0.056 * tendon
      earth = 0.35 * ramp(-h, 0, 1.4) + 0.22 * thumb
    }
    c.setXYZ(
      i,
      c.getX(i) * (0.994 + light - 0.035 * earth),
      c.getY(i) * (1.036 + light - 0.049 * flush - 0.076 * earth),
      c.getZ(i) * (1.151 + light - 0.064 * flush - 0.115 * earth)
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
  if (forged && !foot && !support) g.translate(-0.02, 3.66, 0.2)
}

// Tuck the locks behind the ears. The hair in the panel ends at the nape,
// with a row of short hooks picking up the light along the outer edge.
function portrait(g, face, forged) {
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
      if (forged) {
        pt.y += 0.088 * tip - 0.089 * ramp(y, 0.3, 1.06)
        const side = ramp(u, 0.37, 0.66)
        pt.z -= 0.125 * side * ramp(z, -0.42, 0.18) * ramp(y, -0.21, 0.34)
        pt.x *= 1 + 0.08 * side * bell((y - 0.14) / 0.46)
        pt.z -= 0.144 * ramp(-y, 0.61, 1.21)
        pt.z += 0.032 * tip * sin(curl * 1.42)
      }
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
      const hinge = bell((y + 0.58) / 0.209, (z - 0.19) / 0.283)
      const arch = forward * bell((u - 0.417) / 0.183, (y + 0.173 - 0.21 * (u - 0.36)) / 0.106)
      const lip = forward * bell((y + 0.45) / 0.067, x / 0.242)
      const rim = forward * bell((u - 0.268) / 0.151, (y + 0.07 - 0.13 * (u - 0.28)) / 0.036)
      // Move the lids, lips and nose contours in the same frame as the head.
      pt.x *= 1 + 0.051 * hinge - 0.139 * jaw - 0.036 * forward - 0.044 * mouth
      pt.y -= 0.024 * mouth + 0.019 * jaw
      pt.z += 0.034 * bridge + 0.039 * chin + 0.017 * mouth + 0.024 * arch + 0.013 * lip
      if (forged) {
        // In profile the short lower lip and chin sit almost on the
        // vertical through the nose. The jaw rises behind the chin.
        const plane = ramp(-y, 0.46, 0.81)
        pt.z += 0.064 * plane * ramp(z, 0.06, 0.55) + 0.027 * mouth
        pt.y += ramp(-y, 0.29, 0.91) * (0.237 - 0.265 * ramp(z, 0.05, 0.67))
        pt.x *= 1 - 0.061 * plane
        // The profile turns up to meet the blessing. Lift the root of the
        // nose with the orbit, then taper the lift towards the crown.
        const brow = ramp(y, -0.31, 0.015) * (1 - ramp(y, 0.36, 0.93))
        const tip = forward * bell(x / 0.164, (y + 0.228) / 0.144)
        const orbit = forward * ramp(u, 0.03, 0.21) * (1 - ramp(u, 0.41, 0.63))
        pt.y += forward * (0.112 + 0.064 * brow) * (1 - ramp(y, 0.34, 0.96)) + 0.103 * tip
        pt.z -= brow * (0.104 * forward + 0.044 * orbit)
        pt.z += 0.017 * tip + 0.041 * plane * forward - 0.079 * chin
        pt.y -= 0.094 * ramp(y, 0.42, 0.99)
      }
      if (skull && c.getX(i) > 0.58) {
        const cheek =
            forward * bell((u - 0.392) / 0.195, (y + 0.17) / 0.16) +
            1.9 * ramp(u, 0.59, 0.74) * bell((y + 0.12) / 0.19),
          temple = bell((u - 0.531) / 0.142, (y - 0.169) / 0.229),
          wash = fb(11 * x + 4.2 * z, 4.81 * y - 1.9 * z),
          light =
            1 +
            0.038 * wash +
            0.083 * rim +
            0.062 * arch -
            0.061 * hinge -
            0.042 * lip +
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
  if (forged && !hair && !skull) softenLid(g, face)
}

// A small returning lock at each temple breaks the straight edge over
// the ear. A finer line of yellow ochre follows its outer curve.
function temples(f, face) {
  for (const side of [-1, 1]) {
    if (!f.classic) {
      // Several loose hairs return across the temple and coil in front
      // of the ear. Keep their roots and tips inside the swept hair.
      for (let strand = 0; strand < 9; strand++) {
        const ring = Array.from({ length: 35 }, (_, j) => {
          const t = j / 34
          const turn = 12.1 * t + 0.32 * strand
          const loop = ramp(t, 0.21, 0.65)
          const radius = 0.064 + 0.023 * sin(2.59 * strand)
          const pt = new T.Vector3(
            side * (0.636 + 0.203 * sin(Math.PI * t) + 0.02 * cos(turn)),
            0.492 - 0.812 * t + loop * radius * sin(turn),
            -0.18 + 0.164 * sin(Math.PI * t) + radius * cos(turn) + 0.01 * strand
          )
          return pt.multiplyScalar(face.h).applyMatrix4(face.frame).toArray()
        })
        bind(
          f.curl(ring, [0.012, 0.089, 0.053, 0.025, 0.003], strand % 3 ? 0x56360f : 0x956521, 34, 5),
          face.slot
        )
      }
      continue
    }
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

// The index finger rests on the far thigh. Turn the whole forearm
// around the elbow, keeping the palm and fingers rigid. Follow the skin
// from the wrist so the nearby thigh cannot be dragged along with it.
function restOnThigh(f, body, hand, rim) {
  const elbow = new T.Vector3(...f.p(155, 768, -17))
  const point = new T.Vector3()
  const angle = -0.085
  const axis = new T.Vector3(0, 0, 1)
  const p = body.attributes.position
  const faces = body.index.array
  const neighbors = new Map()
  for (let i = 0; i < faces.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const k = faces[i + j]
      if (p.getX(k) <= elbow.x + 2) continue
      if (!neighbors.has(k)) neighbors.set(k, [])
      neighbors.get(k).push(faces[i + ((j + 1) % 3)], faces[i + ((j + 2) % 3)])
    }
  }
  const arm = new Set(rim)
  for (const k of arm) {
    if (!neighbors.has(k)) continue
    for (const next of neighbors.get(k)) arm.add(next)
    point.fromBufferAttribute(p, k).sub(elbow)
    point.applyAxisAngle(axis, angle * ramp(point.x, 2, 9)).add(elbow)
    p.setXYZ(k, point.x, point.y, point.z)
  }
  body.computeVertexNormals()
  hand
    .translate(-elbow.x, -elbow.y, -elbow.z)
    .rotateZ(angle)
    .translate(...elbow)
}

export function adam(f, start, face) {
  // skinCage prepends the joined skin. The hands, feet and portrait follow
  // the shapes that were present when sitter was called.
  if (!f.shapes[0].userData.somaBody) model(f, f.shapes[0], face)
  bindBody(f, f.shapes[0], face)
  for (const g of f.shapes.slice(start + 1)) {
    if (g.attributes.joints) portrait(g, face, !f.classic)
    else if (g.userData.nativeHand?.lengths) {
      const wrists = f.shapes[0].userData.somaBody?.wrists
      if (wrists) {
        const far = g.userData.nativeHand.side < 0
        const rim = wrists[Number(far)]
        if (far) restOnThigh(f, f.shapes[0], g, rim)
        closeWrist(g, f.shapes[0], rim)
      }
    } else extremity(f, g)
  }
  if (!f.classic) face.eyeline = 0.215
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
