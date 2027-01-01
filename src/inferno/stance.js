import { Vector3, Quaternion, Matrix4, Euler, MathUtils } from 'three'
const v = (...a) => new Vector3(...a)
const unit = (a) => v(...a).normalize()
const D = Math.PI / 180
export const turn = (y = 0, x = 0, z = 0) =>
  new Quaternion().setFromEuler(new Euler(D * x, D * y, D * z, 'YXZ'))
const axis = (dir, angle) => new Quaternion().setFromAxisAngle(dir, D * angle)
const compose = (a, b) => a.clone().multiply(b)
const down = v(0, -1, 0),
  front = v(0, 0, 1)
function basis(dir, face) {
  const y = dir.clone().normalize()
  const x = y.clone().cross(face).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)))
}
const orient = (a, b, c, d) => basis(c, d).multiply(basis(a, b).invert())

// Shoulder elevation, spread, elbow flexion and inward swing.
// Thigh elevation, spread, knee flexion, external rotation and ankle.
const idle = [-5, 9, 17, 25, 0.18],
  foot = [4, 4, 7, 7],
  fold = [86, 10, 92, 5],
  kneel = [11, 9, 101, 6, 45]
const ear = { elbow: [0.49, 0.05, 0.87], fore: [-0.6, 0.65, -0.51], curl: 0.28 }
const shade = { elbow: [0.7, 0.08, 0.71], fore: [-0.63, 0.7, -0.13], curl: 0.38 }
const mirror = ({ elbow, fore, curl }) => ({
  elbow: [-elbow[0], ...elbow.slice(1)],
  fore: [-fore[0], ...fore.slice(1)],
  curl,
})
export const poses = {
  stand: {},
  walk: {
    armL: [22, 9, 24, 25],
    armR: [-32, 12, 25, 18],
    legL: [-11, 4, 23, 6, 26],
    legR: [23, 4, 18, 1],
    twist: -13,
    lean: 6,
  },
  run: {
    armL: [40, 14, 75, 20, 0.76],
    armR: [-61, 16, 87, 5, 0.83],
    legL: [-25, 8, 61, 4, 42],
    legR: [53, 7, 66, 6, 3],
    twist: -19,
    lean: 24,
    look: [9, -16],
  },
  plead: { armL: [102, 20, 34, 30], armR: [110, 18, 32, 33], look: [0, -30], lean: -8 },
  reach: { armL: [155, 19, 12, 4, 0.5], armR: [48, 55, 32, 22], tilt: 9, look: [27, -24] },
  guard: {
    armL: [3, 19, 99, 44, 0.62],
    armR: [28, 20, 91, 25, 0.8],
    legL: [28, 11, 28, 3],
    legR: [0, 16, 19, 23, 19],
    lean: 7,
    twist: 21,
  },
  cover: { armL: ear, armR: mirror(ear), lean: 12, look: [0, 9] },
  despair: {
    armL: shade,
    armR: mirror(shade),
    lean: 31,
    look: [0, 17],
    legL: [29, 5, 28],
    legR: [14, 6, 28, 12, 7],
  },
  crouch: {
    legL: [108, 23, 133, 26, 4],
    legR: [103, 21, 125, 25],
    armL: [30, 27, 32, 9],
    armR: [49, 19, 26, 11],
    lean: 32,
    look: [0, -18],
  },
  kneel: { legL: kneel, legR: kneel, lean: 7, armL: [35, 15, 66, 37], armR: [29, 14, 63, 38] },
  lunge: { legL: [88, 12, 83, 10], legR: kneel, lean: 15, armL: [8, 21, 39, 9], armR: [70, 27, 43, 12] },
  sit: { legL: fold, legR: fold, armL: [-9, 16, 74, 27], armR: [-6, 16, 78, 32], lean: 8 },
  ground: {
    legL: [92, 7, 12, 4, 18],
    legR: [102, 16, 42, 15, 7],
    lean: -13,
    armL: [-26, 14, 8, 2],
    armR: [-37, 23, 15, 10],
  },
  crawl: {
    legL: [99, 10, 107, 6, 37],
    legR: [80, 12, 96, 9, 43],
    armL: [99, 12, 24, 9],
    armR: [72, 11, 31, 8],
    pitch: 81,
    look: [3, -27],
  },
  bent: {
    lean: 72,
    armL: [63, 11, 13, 14],
    armR: [71, 10, 19, 18],
    legL: [39, 8, 43],
    legR: [17, 11, 34, 12, 10],
  },
  skate: {
    lean: 55,
    armL: [-15, 44, 23, 22],
    armR: [33, 17, 26, 6],
    legL: [66, 9, 94, 4],
    legR: [-22, 19, 19, 11, 32],
    look: [-21, -22],
  },
  lie: {
    pitch: -90,
    legL: [6, 10, 12, 22, 27],
    legR: [6, 8, 7, 14, 20],
    armL: [-5, 32, 19, 12],
    armR: [2, 53, 15, 4],
    look: [-33, 11],
  },
  prone: {
    pitch: 90,
    legL: [-3, 10, 7, 12, 39],
    legR: [-3, 6, 8, 14, 41],
    armL: [166, 27, 19, 8],
    armR: [142, 36, 29, 23],
    look: [56, -18],
  },
  hang: {
    armL: [164, 17, 11, 6, 0.75],
    armR: [160, 12, 14, 7, 0.8],
    legL: [19, 6, 33, 5, 35],
    legR: [6, 5, 19, 14, 33],
    look: [16, 25],
  },
  spread: { armL: [48, 77, 16, 16], armR: [36, 78, 18, 20], legL: [4, 17, 12], legR: [8, 15, 17] },
  fall: {
    roll: 123,
    armL: [128, 52, 27, 16],
    armR: [-17, 53, 41, 17],
    legL: [76, 10, 96],
    legR: [-23, 16, 31, 11, 25],
    lean: 17,
  },
  swim: {
    pitch: 83,
    armL: [167, 18, 23, 21],
    armR: [-12, 23, 35, 9],
    legL: [-1, 8, 9, 8, 38],
    legR: [11, 5, 38, 6, 32],
    look: [17, -34],
  },
  sing: { armL: [-12, 18, 91, 39, 0.3], armR: [19, 13, 77, 27], look: [-13, -23], lean: 4 },
}
export function stance(actor, spec, local, beat) {
  const j = actor.table
  const delta = (a, b) => j[b].rest.clone().sub(j[a].rest)
  const { lean = 0, tilt = 0, twist = 0, look = [0, 0, 0] } = spec
  const breath = beat * (spec.motion ?? 1)
  const chest = turn(twist, lean - 1.5 * breath, tilt + 0.6 * breath)
  const hips = turn(twist * 0.21, MathUtils.clamp(lean * 0.43, -22, 39), tilt * 0.26)
  const head = compose(chest, turn((look[0] ?? 0) + 3 * breath, (look[1] ?? 0) - 2 * breath, look[2]))
  const q = {
    Hips: hips,
    Spine1: hips.clone().slerp(chest, 0.37),
    Spine2: hips.clone().slerp(chest, 0.71),
    Chest: chest,
    Neck1: chest.clone().slerp(head, 0.4),
    Neck2: chest.clone().slerp(head, 0.7),
    Head: head,
  }
  if (spec.jaw) q.Jaw = compose(head, turn(0, MathUtils.lerp(...spec.jaw, beat)))
  actor.pose(q)
  for (const s of [1, -1]) {
    const side = s > 0 ? 'Left' : 'Right',
      key = side[0]
    const thigh = side + 'Leg',
      shin = side + 'Shin',
      ankle = side + 'Foot'
    const [lift = 4, spread = 4, bend = 7, out = 6, toe = 0] = spec['leg' + key] ?? foot
    let femur = turn(s * out, -lift, s * spread)
    let calf = compose(femur, turn(0, bend))
    if (spec.saddle) {
      // Abduct both thighs around the barrel. The knee hinge is normal
      // to the plane through hip, knee and ankle, even on a narrow deer.
      const [width, reach, sweep] = spec.saddle
      const knee = unit([s * width, -0.38, reach]),
        shinDir = unit([s * 0.045, -1, -sweep])
      const hinge = knee.clone().cross(shinDir).normalize()
      femur = orient(down, v(-1, 0, 0), knee, hinge)
      calf = orient(down, v(-1, 0, 0), shinDir, hinge)
    }
    // Both segments share a lateral axis, including under deep flexion.
    for (const [a, b, rot] of [
      [thigh, shin, femur],
      [shin, ankle, calf],
    ])
      q[a] = orient(
        delta(a, b),
        front,
        down.clone().applyQuaternion(rot),
        front.clone().applyQuaternion(rot)
      )
    q[ankle] = compose(calf, turn(s * 3, toe))
    q[side + 'ToeBase'] = compose(q[ankle], turn(0, -0.22 * toe))
    const upper = side + 'Arm',
      lower = side + 'ForeArm',
      hand = side + 'Hand'
    const a = delta(upper, lower),
      b = delta(lower, hand)
    const arm = spec['arm' + key] ?? idle
    let humerus,
      ulna,
      hinge,
      curl = arm.curl ?? 0.2
    if (Array.isArray(arm)) {
      const [raise = 0, fan = 10, flex = 15, swing = 10, grip = 0.2] = arm
      curl = grip
      const rot = compose(chest, turn(0, -raise, s * fan)).multiply(turn(-s * swing))
      humerus = down.clone().applyQuaternion(rot)
      hinge = v(-1, 0, 0).applyQuaternion(rot)
      ulna = humerus.clone().applyAxisAngle(hinge, flex * D)
    } else if (arm.target) {
      const start = j[upper].point
      const dir = local(arm.target).sub(start),
        u = a.length(),
        l = b.length()
      const r = MathUtils.clamp(
        dir.length(),
        Math.sqrt(u * u + l * l + 2 * u * l * Math.cos(143 * D)),
        u + l - 0.01
      )
      dir.normalize()
      const along = (u * u - l * l + r * r) / (2 * r)
      const pole = arm.pole ? local(arm.pole).sub(start) : v(s, -1, -0.4)
      pole.projectOnPlane(dir).normalize()
      humerus = dir
        .clone()
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, u * u - along * along)))
      ulna = dir.multiplyScalar(r).sub(humerus).normalize()
      humerus.normalize()
    } else {
      humerus = unit(arm.elbow)
      ulna = unit(arm.fore)
    }
    if (!hinge) {
      hinge = humerus.clone().cross(ulna)
      if (hinge.lengthSq() < 0.00001) hinge = v(-1, 0, 0).projectOnPlane(humerus)
      if (hinge.lengthSq() < 0.00001) hinge = v(0, 0, -1)
      hinge.normalize()
      ulna = humerus.clone().applyAxisAngle(hinge, Math.min(humerus.angleTo(ulna), D * 143))
    }
    const restAxis = a.clone().cross(b)
    q[upper] = orient(a, restAxis, humerus, hinge)
    q[lower] = orient(b, restAxis, ulna, hinge)
    const across = delta(hand + 'Pinky2', hand + 'Index2')
    const along = delta(hand, hand + 'Middle2')
    const radial = across.clone().applyQuaternion(q[lower]).projectOnPlane(ulna).normalize()
    const pronation = spec['pronation' + key]
    if (pronation) radial.applyAxisAngle(ulna, pronation * D)
    // Transport the forearm's radial axis through a bent wrist without
    // introducing a second twist when the palm bears weight.
    const direction = spec['palm' + key]
    const handDir = direction ? unit(direction) : ulna
    if (direction) radial.applyQuaternion(new Quaternion().setFromUnitVectors(ulna, handDir))
    q[hand] = orient(along, across, handDir, radial)
    const palm = handDir.clone().cross(radial).multiplyScalar(s)
    const knuckle = handDir.clone().cross(palm)
    for (const [i, name] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
      const digit = hand + name
      const flex = arm.fingers?.[i] ?? (i === 0 ? arm.indexCurl : undefined) ?? curl
      for (let k = 2; k <= 4; k++) {
        const n = digit + k
        const dir = delta(n, digit + (k === 4 ? 'End' : k + 1))
          .applyQuaternion(q[hand])
          .normalize()
        const to = handDir
          .clone()
          .applyQuaternion(axis(knuckle, [0, 0, 59, 142, 196][k] * (flex + 0.019 * i)))
        to.addScaledVector(radial, (1.5 - i) * 0.049 * (1 - flex)).normalize()
        q[n] = new Quaternion().setFromUnitVectors(dir, to).multiply(q[hand])
      }
    }
    q[hand + 'Thumb1'] = axis(handDir, s * curl * 37).multiply(q[hand])
  }
  actor.pose(q)
}
