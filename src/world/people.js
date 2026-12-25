import { Model, ink, ivory, gold, brown, teal } from './art.js'
import { X, Z, base } from './map.js'
const skins = [0xe8c796, 0xe0b587, 0xf2d7a6, 0x845133, 0xb57a52, 0xa8967b]
const hair = [0x94602d, 0x492921, 0xc48c43, 0x211918, 0x3b251d, 0x272023]
// Reuse posed sculptures. The origin is on the soles except for the seat
// of a mounted figure. +Z is the direction of the gaze.
function sculpt(m, pose, k) {
  const c = skins[k],
    h = hair[k],
    sit = pose === 'sit',
    ride = pose === 'ride',
    kneel = pose === 'kneel',
    swim = pose === 'swim',
    stoop = pose === 'bend',
    guard = pose === 'guard',
    lift = pose === 'lift'
  const pelvis = ride ? 0.1 : sit ? 0.153 : kneel ? 0.505 : stoop ? 0.79 : 0.923
  const forward = stoop ? 0.424 : ride ? 0.143 : kneel ? 0.118 : sit ? -0.1 : 0.014
  const shoulder = pelvis + (stoop ? 0.34 : 0.529),
    head = shoulder + 0.238
  const suit = guard ? 0x393842 : c
  m.oval([0, pelvis, 0], [0.181, 0.178, 0.152], suit, [], 14)
  m.curl(
    [
      [0, pelvis, 0],
      [0, pelvis + 0.146, forward * 0.29],
      [0, shoulder - 0.119, forward * 0.81],
      [0, shoulder, forward],
      [0, shoulder + 0.08, forward + 0.013],
    ],
    [0.157, 0.127, 0.173, 0.161, 0.062],
    suit,
    11,
    12
  )
  m.oval([0, shoulder - 0.05, forward], [0.223, 0.115, 0.109], suit, [], 13)
  m.rod([0, shoulder + 0.02, forward], [0, head, forward + 0.048], 0.086, 0.059, c)
  const portrait = m.oval([0, head, forward + 0.041], [0.11, 0.149, 0.119], c, [0.132], 23)
  // Three faces by the cherries in the central panel, with painted side planes.
  if (k < 3) {
    m.wing = 1
    m.wash(
      portrait,
      [
        [770, 774, 15, 23],
        [785, 767, 14, 22],
        [800, 766, 14, 22],
      ][k],
      0.87
    )
  }
  m.oval([0, head + 0.043, forward + 0.006], [0.119, 0.126, 0.122], h, [], 14)
  for (const d of [-1, 1]) {
    m.oval(
      [d * 0.047, head + 0.004, forward + 0.149],
      [0.014, 0.005, 0.003],
      ink,
      [0, 0.29 * d, -0.074 * d],
      7
    )
    m.oval([d * 0.105, head, forward + 0.028], [0.021, 0.034, 0.017], c, [], 7)
  }
  m.oval([0, head - 0.023, forward + 0.155], [0.015, 0.033, 0.022], c, [-0.28], 9)
  m.oval([0, head - 0.065, forward + 0.143], [0.029, 0.006, 0.004], brown, [], 8)
  if (guard) {
    m.oval([0, head + 0.099, forward + 0.031], [0.162, 0.157, 0.177], teal, [], 13)
    m.ring([0, head + 0.036, forward + 0.038], 0.167, 0.023, gold, undefined, 17)
    m.rod([0.3, 0, 0.26], [0.28, 2.44, 0.26], 0.022, 0.015, brown)
    m.rod([0.28, 2.4, 0.26], [0.28, 2.9, 0.26], 0.075, 0.002, ivory)
  } else
    for (let i = -3; i <= 3; i++) {
      const x = Math.sin(i * 0.548) * 0.103,
        z = forward - Math.cos(i * 0.548) * 0.093
      m.curl(
        [
          [x * 0.67, head + 0.112, z],
          [x, head + 0.024, z],
          [x * 1.06, head - 0.092, z - 0.04],
          [x * 1.27, head - (k % 2 ? 0.133 : 0.372) - 0.024 * Math.sin(i * 4), z - 0.08],
        ],
        [0.027, 0.037, 0.033, 0.014],
        i % 3 ? h : brown,
        7,
        5
      )
    }
  for (const d of [-1, 1]) {
    const a = d * 0.095
    const knee = ride
      ? [d * 0.429, -0.158, 0.315]
      : sit
        ? [a * 1.53, d > 0 ? 0.294 : 0.472, 0.412]
        : kneel
          ? [a * 1.37, 0.082, 0.128]
          : stoop
            ? [a * 1.43, 0.399, 0.23]
            : [a * 1.27, 0.474, 0.047 + d * 0.121]
    const ankle = ride
      ? [d * 0.512, -0.538, 0.055]
      : sit
        ? [a * 2, 0.071, d > 0 ? 0.773 : 0.573]
        : kneel
          ? [a * 1.64, 0.09, -0.309]
          : [a * 1.26, 0.086, d * 0.157]
    const [x, y, z] = knee
    m.curl(
      [
        [a, pelvis, 0],
        [a * 0.52 + x * 0.48, pelvis * 0.54 + y * 0.46, z * 0.44],
        knee,
        [(x + ankle[0]) / 2, y * 0.58 + ankle[1] * 0.42, (z + ankle[2]) * 0.5 - 0.032],
        ankle,
      ],
      [0.112, 0.104, 0.064, 0.074, 0.036],
      c,
      17,
      9
    )
    m.oval(
      [ankle[0], ankle[1] - 0.039, ankle[2] + (kneel ? -0.064 : 0.069)],
      [0.052, 0.045, 0.121],
      c,
      [0.12],
      9
    )
    let elbow = [d * 0.249, shoulder - 0.318, forward + 0.033],
      hand = [d * 0.203, shoulder - 0.596, forward + 0.176]
    if (lift || (pose === 'reach' && d > 0)) {
      elbow = [d * 0.33, shoulder + 0.267, forward + 0.116]
      hand = [d * 0.158, shoulder + 0.53, forward + 0.173]
    } else if (ride || sit || guard || kneel) {
      elbow = [d * 0.249, shoulder - 0.279, forward + 0.086]
      hand = [d * (guard ? 0.29 : 0.1), shoulder - 0.258 + d * 0.078, forward + (guard ? 0.251 : 0.404)]
    } else if (swim || pose === 'open' || pose === 'reach') {
      elbow = [d * 0.45, shoulder - 0.153, forward + 0.151]
      hand = [d * 0.59, shoulder - 0.089, forward + 0.387]
    } else if (stoop) {
      elbow = [d * 0.231, shoulder - 0.296, forward + 0.154]
      hand = [d * 0.138, shoulder - 0.56, forward + 0.201]
    }
    m.curl(
      [
        [d * 0.164, shoulder, forward],
        elbow,
        [(hand[0] + elbow[0]) * 0.5, (hand[1] + elbow[1]) * 0.5, (hand[2] + elbow[2]) * 0.5],
        hand,
      ],
      [0.081, 0.051, 0.048, 0.03],
      suit,
      12,
      8
    )
    m.oval(hand, [0.047, 0.075, 0.041], c, [ride || sit || swim ? 1.4 : 0.37, 0, -d * 0.36], 9)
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
    o = m.place()
    cache.set(key, o)
  }
  o.position.set(X(u), y, Z(v))
  o.scale.setScalar(s)
  o.rotation.set(tilt, yaw, lean, 'YXZ')
  if (
    !tilt &&
    !lean &&
    pose !== 'ride' &&
    pose !== 'swim' &&
    v < 977 &&
    Math.abs(y - base(u, v)) < 0.01
  ) {
    w.block(o.position.x, o.position.z, (pose === 'sit' ? 0.184 : 0.133) * s)
  }
  return o
}
