import { underFish } from './longtail.js'
import { BufferGeometry, Matrix4, Vector3 } from 'three'
import { plant } from '../acting.js'
import { surfaceSampler } from '../sculpt.js'
import { bluePike } from './bluePike.js'
import { redFin } from './redFin.js'
import { inkHare } from './inkHare.js'

// The pad behind the knuckles, rather than the wrist, touches the scales.
// Preserve any independent curl authored for the fingers of this sitter.
function reach(a, d, pole) {
  const { id, shoulder, elbow, wrist, knuckle, finger } = a.body.arms.find((x) => x.d === d)
  const { b } = a
  const along = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const normal = new Vector3(-d, 0, 0.18)
  normal
    .addScaledVector(along, -normal.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const side = new Vector3().crossVectors(normal, along)
  const rest = new Matrix4()
    .makeBasis(normal, along, side)
    .setPosition(...wrist)
    .invert()
  const offset = new Vector3(),
    local = new Matrix4(),
    curl = new Matrix4()
  return (frame, pad, up, inward, depth = 0.031) => {
    local.copy(a.o.matrixWorld).invert().multiply(frame)
    along.copy(up).transformDirection(local)
    normal.copy(inward).transformDirection(local)
    side.crossVectors(normal, along).normalize()
    normal.crossVectors(along, side)
    offset.copy(pad).applyMatrix4(local).addScaledVector(along, -0.079).addScaledVector(normal, -depth)
    const hand = b[id + 2]
    curl.copy(hand).invert().multiply(b[finger])
    hand.makeBasis(normal, along, side).setPosition(offset).multiply(rest)
    plant(b, id, shoulder, elbow, wrist, b[2], hand, pole)
    b[finger].multiplyMatrices(hand, curl)
  }
}

function support(flank, x, y) {
  const z = flank(x, y)
  const dz = (flank(x, y + 0.023) - flank(x, y - 0.023)) / 0.046
  const dx = (flank(x + 0.023, y) - flank(x - 0.023, y)) / 0.046
  return [new Vector3(x, y, z), new Vector3(dx, dz, -1).normalize()]
}

export function lift(w, members) {
  const [l, m, r] = members
  const [left, mid, right] = members.map(({ group }) => group.children[1].actor)
  for (const rider of [left, mid, right]) rider.trackMount = true
  const fish = bluePike(w),
    red = redFin(w),
    hare = inkHare(w)
  m.group.add(fish)
  fish.add(red, hare)
  red.position.set(-2.406, -0.157, 0)
  // Block the projecting tail and the catch on the walkable side of the row.
  m.actor.beast.bounds = [
    [-1.52, 0, 0.23, 1.85],
    [-1.995, 0, 0.195, 1.51],
    [-2.46, 0, 0.175, 1.06],
    [-2.84, 0, 0.13, 0.74],
  ]
  l.actor.beast.bounds = [[0.57, -1.19, 0.36, 3.55]]
  r.actor.beast.bounds = [[0.59, 1, 0.285, 3.4]]
  const g = fish.geometry
  const flank = surfaceSampler(g, -0.52, 0.17)
  const top = new BufferGeometry()
    .setAttribute('position', g.attributes.position.clone())
    .setIndex(g.index)
    .rotateX(Math.PI / 2)
  const crown = surfaceSampler(top, -0.2, 0.2)
  // The forepaws sit further inboard than the haunches. Lower the hind
  // feet into the cross-slope of the scales, allowing for the facets of
  // the coarse section between the midline and the nearest ray.
  hare.position.set(-0.39, crown(-0.39, 0) - (w.cpu ? 0.025 : 0.0225), 0)
  hare.rotation.z = Math.atan2(crown(-0.12, 0) - crown(-0.66, 0), 0.54) - 0.057
  top.dispose()
  const [front, inward] = support(flank, -1.215, -0.412)
  const [back, away] = support(flank, 1.718, -0.086)
  const lowerNeck = underFish(m.actor)
  const chin = reach(left, -1, [-0.57, -1, 0.11])
  const tail = reach(right, -1, [-0.81, -0.94, 0.29])
  const take = reach(mid, -1, [0.18, -1, -0.55])
  const give = reach(right, 1, [0.04, -1, 0.73])
  const thumb = new Vector3(0.98, -0.18, -0.15),
    raised = new Vector3(0.06, 1, 0.05)
  const x = new Vector3(),
    y = new Vector3(),
    z = new Vector3()
  const a = new Vector3(),
    c = new Vector3(),
    meet = new Vector3(),
    one = new Vector3(),
    two = new Vector3()
  const local = new Matrix4(),
    frame = new Matrix4()
  function bearing(p, { actor, group }) {
    return p
      .set(0.588, 3.047, 0)
      .applyMatrix4(actor.b[1])
      .applyMatrix4(group.matrixWorld)
      .applyMatrix4(local)
  }
  function joint(p, rider, id) {
    return p
      .fromArray(rider.body.arms[id].shoulder)
      .applyMatrix4(rider.b[2])
      .applyMatrix4(rider.o.matrixWorld)
      .applyMatrix4(local)
  }
  function balance() {
    // Reconstruct a single rigid load from the two outer mounts. Their
    // forefeet can be on opposite gradients at the edge of the pond.
    local.copy(m.group.matrixWorld).invert()
    bearing(a, l)
    bearing(c, r)
    x.subVectors(c, a).normalize()
    z.set(-1, 0, 0)
    y.crossVectors(z, x).normalize()
    z.crossVectors(x, y).normalize()
    fish.position.lerpVectors(a, c, 0.5).addScaledVector(x, 0.075)
    // Protect the middle rider where the three paths break slope at
    // different times. Follow his crown only when it approaches the belly.
    meet
      .fromArray(mid.body.face.origin)
      .applyMatrix4(mid.b[3])
      .applyMatrix4(mid.o.matrixWorld)
      .applyMatrix4(local)
    const room = meet.sub(fish.position).dot(z)
    fish.position.addScaledVector(z, Math.min(0, room - 0.524))
    fish.quaternion.setFromRotationMatrix(frame.makeBasis(x, y, z))
    fish.updateWorldMatrix(false, true)
    lowerNeck(fish)
    chin(fish.matrixWorld, front, thumb, inward, 0.056)
    tail(fish.matrixWorld, back, raised, away, 0.03)
    // The other two arms cross in the painted projection. Pass the
    // middle man's hand over the other forearm, leaving the elbows free.
    joint(a, mid, 0)
    joint(c, right, 1)
    x.subVectors(c, a).normalize()
    y.set(0, 1, 0)
    z.crossVectors(x, y).normalize()
    y.crossVectors(z, x).normalize()
    meet.lerpVectors(a, c, 0.5).addScaledVector(y, -0.292)
    one.copy(meet).addScaledVector(z, 0.046).addScaledVector(x, 0.041)
    two.copy(meet).addScaledVector(z, -0.046).addScaledVector(x, -0.041)
    take(m.group.matrixWorld, one, x, y.negate(), 0.027)
    give(m.group.matrixWorld, two, x.negate(), y.negate(), 0.027)
  }
  ;(w.afterHands ??= []).push(balance)
}
