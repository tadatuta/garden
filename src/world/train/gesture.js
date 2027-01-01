import { Model } from '../art.js'
import { hand } from '../extremities.js'
import { skins } from '../portrait.js'

// Repose the existing welded surface. The first loop belongs to the
// forearm. The first vertex weighted to the finger is *after* that loop.
// A displacement between two poses preserves the fitted wrist exactly.
export function openPalm(w, actor, g, arm, spread) {
  const { d, elbow, wrist, finger } = arm
  const model = new Model(w, actor.u, actor.v)
  for (const closed of [true, false])
    hand(model, elbow, wrist, d, skins[actor.k], closed, closed ? 0.2 : spread, -0.07)
  const [grip, open] = model.shapes
  const { rim } = open.userData.nativeHand
  const { position, joints, color } = g.attributes
  let first = 0
  while (first < joints.count && joints.getY(first) !== finger) first++
  const start = first - rim
  const n = open.attributes.position.count
  if (
    start < 0 ||
    start + n > joints.count ||
    joints.getY(start + n - 1) !== finger ||
    joints.getY(start + n) === finger
  )
    throw new Error('Mismatched SOMA palm on ' + actor.o.name)
  const a = grip.attributes.position.array,
    b = open.attributes.position.array
  for (let i = rim; i < n; i++) {
    for (let k = 3 * i; k < 3 * i + 3; k++) position.array[3 * start + k] += b[k] - a[k]
    color.copyAt(start + i, open.attributes.color, i)
  }
}
