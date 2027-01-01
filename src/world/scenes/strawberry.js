import { supportedPose } from '../supportedPose.js'
import { CatmullRomCurve3, MathUtils, Quaternion, Vector3 } from 'three'
import { actorAt, plant, study } from '../acting.js'
import { Model, ivory } from '../art.js'
import { pivot, pulse } from '../rig.js'
import { fairShoulders } from '../fairShoulders.js'
import { sitterPigment } from '../people.js'
import { sweep } from '../sculpt.js'
import { color, clamp, TAU } from '../../paint.js'

// The fork above the figure leaning on the strawberry reads as a headdress.
// Coordinates in the study, relative to the head, with an inferred folded back.
const point = (x, y, z) => [x - 480, 416 - y, z]
const root = point(428, 351, 9)
function vane(m, rows, finish) {
  const stations = [[...root, 2], ...rows.map(([x, y, z, r]) => [...point(x, y, z), r])]
  const spine = new CatmullRomCurve3(stations.map((row) => new Vector3(...row)))
  const samples = finish && m.world.cpu ? 3 : 4
  const sides = finish && m.world.cpu ? 8 : 12
  const path = spine.getPoints(samples * rows.length).map((p, i) => {
    const station = i / samples
    const k = Math.min(rows.length - 1, Math.floor(station))
    const r = MathUtils.lerp(stations[k][3], stations[k + 1][3], station - k)
    return [...p, r, (finish ? 0.24 : 0.39) * r]
  })
  const g = sweep(
    m,
    path,
    (_x, _y, _z, i) => {
      const t = Math.floor(i / sides) / (path.length - 1)
      const angle = ((i % sides) * TAU) / sides
      const across = Math.sin(angle)
      if (!finish)
        return color(0x803d28)
          .lerp(color(0x45221c), clamp(0.94 - 1.9 * t))
          .multiplyScalar(0.86 + 0.18 * across + 0.06 * Math.cos(2 * angle))

      // The painted ivory folds warm toward the rim before the two longer tips turn blue.
      const edge = Math.abs(across) ** 5
      const tip = t + 0.07 * across
      const gold = MathUtils.smoothstep(tip, 0.53, 0.72)
      const blue = finish === 'blue' ? MathUtils.smoothstep(tip - 0.08 * edge, 0.68, 0.83) : 0
      return color(ivory)
        .lerp(color(0x956552), 1 - MathUtils.smoothstep(t, 0.06, 0.51))
        .lerp(color(0xe4c878), gold * (0.42 + 0.44 * edge))
        .lerp(color(0x13364b).lerp(color(0x37627a), edge * 0.42), blue)
        .multiplyScalar(0.91 + 0.1 * Math.cos(angle) ** 4 + 0.09 * across)
    },
    sides
  )
  if (finish) {
    const { position } = g.attributes
    for (let i = 0; i < path.length; i++) {
      const fold = path[i][3] * Math.sin((Math.PI * i) / (path.length - 1))
      for (let j = 0; j < sides; j++) {
        const angle = (j * TAU) / sides
        const across = Math.sin(angle)
        const rise = fold * (0.17 * Math.cos(angle) ** 5 + 0.12 * across ** 2 + 0.09 * across)
        const k = i * sides + j
        position.setZ(k, position.getZ(k) + rise)
      }
    }
    g.computeVertexNormals()
  }
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  m.wash(
    g,
    [
      876 + (480 + min.x) / 3.75,
      782 + (416 - max.y) / 3.75,
      (max.x - min.x) / 3.75,
      (max.y - min.y) / 3.75,
    ],
    0.46
  )
  if (!finish)
    m.curl(
      stations.map(([x, y, z, r]) => [x, y, z + 0.36 * r]),
      [0.8, 1.1, 0.26],
      0xa55c35,
      22,
      5
    )
}

// At the right edge of the group both shins trail on the lawn. Hinge at
// the hips, leaving the ankles planted and taking the load on the hands.
// Each wrist is measured from the bank after the crowd has been arranged.
function kneelByFruit(w, a) {
  if (!a) return
  a.restBend = 1.18
  a.bank = w.ground
  const { b, o, update } = a
  const grips = a.body.arms.map(({ id, d, wrist, elbow, shoulder, finger }) => {
    const aim = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
    const turn = new Quaternion().setFromUnitVectors(aim, new Vector3(-0.07 * d, -1, 0.18).normalize())
    const offset = new Vector3(...wrist).applyQuaternion(turn)
    const palm = new Vector3(0.184 * d, 0, 0.536 + d * 0.055)
    const target = new Vector3()
    const pole = [d * 0.42, 0, -1]
    return (reference = false) => {
      target.copy(palm).applyMatrix4(o.matrixWorld)
      const h = reference ? 0 : (w.height(target.x, target.z) - o.position.y) / o.scale.y
      target.copy(palm).sub(offset)
      target.y += h + 0.174
      b[id + 2].makeRotationFromQuaternion(turn).setPosition(target)
      b[finger].copy(b[id + 2])
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], pole)
    }
  })
  // Roll the axilla into the rib cage in the actual loaded pose.
  // The upright kneel mesh is shared with the rest of the garden.
  sitterPigment(w, o)
  pivot(b[2], b[1], [a.body.hips, a.body.pelvis, 0], a.restBend, 0, 0)
  for (const grip of grips) grip(true)
  fairShoulders(o, 12)
  o.geometry.computeBoundingSphere()
  a.update = (...args) => {
    update(...args)
    for (const grip of grips) grip()
  }
}

export default function (w) {
  const sitter = actorAt(w, 1020, 950)
  if (sitter) {
    const { b, body } = sitter
    sitter.restSquint = 0.21
    // One palm carries the weight. The other follows the lips, even
    // as the head turns towards the visitor. Solve both elbows anew.
    supportedPose(w, sitter, () => {
      for (const { id, shoulder, elbow, wrist, finger, d } of body.arms) {
        const hand = b[id + 2]
        if (d < 0) hand.identity()
        else hand.copy(b[3])
        b[finger].copy(hand)
        // Swing the raised elbow out past the rib cage as the head
        // turns, keeping the thumb, index and berry fixed at the lips.
        const pole = d < 0 ? [-0.6, 0, -1] : [2, -1, -0.21]
        plant(b, id, shoulder, elbow, wrist, b[2], hand, pole, true)
      }
    })
  }
  const actor = actorAt(w, 995, 930)
  kneelByFruit(w, actorAt(w, 1058, 933))
  const berry = w.scene.getObjectByName('Земляника')
  const seeds = new Vector3()
  const stalk = new Vector3()
  const nearSeeds = () => berry?.localToWorld(seeds.set(1.31, 1.8, 1.45))
  const stalkTip = () => berry?.localToWorld(stalk.set(-2.93, 0.16, 2.91))

  // A glance reaches the seated figure around the fruit's near side.
  const beat = (t, ...times) => pulse(t % 19.6, ...times)
  study(
    w,
    995,
    930,
    (t) => {
      const fruit = beat(t, 2.1, 2.8, 3.6, 4.6)
      const glance = beat(t, 3.75, 4.45, 5.25, 6.45)
      return {
        pitch: 0.026 * fruit,
        yaw: -0.046 * glance,
        fix: 0.31 * glance,
        brow: 0.15 * glance,
        breath: 0.14 * fruit,
      }
    },
    sitter
  )
  study(
    w,
    1058,
    933,
    (t) => {
      const reply = beat(t, 4.6, 5.35, 6.25, 7.5)
      const lower = beat(t, 6.65, 7.45, 8.05, 9.3)
      return {
        yaw: 0.045 * reply,
        pitch: 0.032 * lower - 0.027 * reply,
        fix: 0.32 * reply + 0.18 * lower,
        squint: 0.12 * lower,
        incline: 0.026 * lower,
        brow: 0.16 * reply,
        breath: 0.17 * lower,
      }
    },
    nearSeeds
  )
  study(
    w,
    1020,
    950,
    (t) => {
      const inhale = beat(t, 5.3, 6.1, 6.35, 7.95)
      const smile = beat(t, 6.25, 7.1, 8.1, 9.65)
      return {
        fix: 0.22 * smile,
        squint: 0.04 * smile,
        part: 0.11 * inhale,
        leftCurl: 0.15 * inhale - 0.088 * smile,
        brow: 0.13 * inhale,
        smile: 0.22 * smile,
        breath: 0.24 * inhale - 0.085 * smile,
      }
    },
    stalkTip
  )

  if (!actor) return
  const { face } = actor.body
  const hat = new Model(w, 995, 930, 'Двуцветные перья у земляники')
  const red = 0x743623
  hat.oval(point(478, 377, -9), [31, 12, 35], red, [0, 0, -0.13], 22)
  vane(hat, [
    [457, 365, -5, 10],
    [505, 362, -11, 17],
    [547, 357, -6, 14],
    [582, 350, 5, 8],
    [602, 330, 10, 0],
  ])
  vane(hat, [
    [442, 387, -3, 10],
    [441, 432, -5, 15],
    [438, 481, 2, 14],
    [425, 514, 12, 8],
    [404, 529, 21, 0],
  ])
  vane(
    hat,
    [
      [458, 359, 20, 6],
      [489, 351, 23, 12],
      [512, 341, 20, 9],
      [534, 333, 17, 0],
    ],
    'blue'
  )
  vane(
    hat,
    [
      [427, 385, 20, 8],
      [431, 422, 23, 12],
      [426, 444, 20, 10],
      [417, 471, 22, 0],
    ],
    'blue'
  )
  vane(
    hat,
    [
      [440, 369, 22, 6],
      [453, 382, 28, 7],
      [463, 391, 31, 0],
    ],
    'cream'
  )
  for (const [x, y, z] of [
    [524, 364, -4],
    [447, 468, 4],
  ]) {
    hat.oval(point(x, y, z), [4, 5, 2], 0x502417, [], 10)
    hat.oval(point(x - 1, y - 1, z + 1.6), [1.6, 2.1, 1], ivory, [], 8)
  }
  hat.oval(root, [9, 10, 8], red)
  const cap = hat.place()
  actor.o.add(cap)
  cap.matrixAutoUpdate = false
  const rest = face.frame.clone().scale(new Vector3().setScalar(face.h / 43))
  cap.matrix.copy(rest)
  // The hooked twig is free to flex at the knot, carrying both dark fruits.
  const twig = new Model(w, 995, 930, 'Две чёрные ягоды на усике')
  twig.curl(
    [
      [0, 0, 0],
      [-12, 25, 0],
      [-10, 65, 2],
      [6, 101, 6],
      [36, 112, 9],
      [43, 89, 11],
    ],
    [5, 2.7, 1.8, 1.5, 2.3, 0.24],
    red,
    38,
    8
  )
  for (const d of [-1, 1]) {
    const x = d * 16 - 9,
      y = 44 + 4 * d
    twig.curl(
      [
        [-11, 28, 0],
        [-10, 53, 0],
        [x, 56 + 4 * d, 2],
        [x, y, 4],
      ],
      [1.7, 1.2, 1, 0.7],
      0x574022
    )
    twig.oval(
      [x, y, 4],
      [10, 11.5, 10],
      (_, h, z) => color(0x130f14).lerp(color(0x58503c), clamp(0.22 + (h - y) * 0.034 + z * 0.014)),
      [0, 0, d * 0.2],
      18
    )
    twig.oval([x - 4, y + 5, 12], [2, 2.7, 1], ivory, [0, 0, -0.5], 9)
    twig.curl(
      [
        [-9, 23, 0],
        [d * 16 - 5, 12, 3],
        [d * 27, 13 + 6 * d, 4],
      ],
      [3, 2, 0.23],
      red
    )
  }
  const stem = twig.place()
  cap.add(stem)
  stem.position.set(...root)
  stem.userData.foley = { profile: ['silk', 6.7, 0.066, 16, 1.22, 'brush'], point: [-8, 46, 2] }
  const move = actor.update
  actor.update = (a, t, ...args) => {
    move(a, t, ...args)
    cap.matrix.multiplyMatrices(a.b[face.slot], rest)
    cap.matrixWorldNeedsUpdate = true
    stem.rotation.z = 0.075 * Math.sin(t * 1.67) + 0.024 * Math.sin(t * 3.7 + 0.8)
    stem.rotation.x = 0.046 * Math.sin(t * 1.67 - 0.86)
  }
}
