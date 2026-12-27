import { reachDown } from './reachDown.js'
import { sword } from './sword.js'
import { support, stoop } from './support.js'
import { corner } from './corner.js'
import { haft } from './haft.js'
import { Matrix4, Quaternion, Vector3 } from 'three'
import listener from './listener.js'
import witness from './witness.js'
import dealer from './dealer.js'
import captive from './captive.js'
import { X, Z, base } from '../map.js'
import { person } from '../people.js'
import { penitent } from '../costume.js'
import { seatOnBank, kneePads } from '../retinue/ground.js'
import { watch, whisper } from './response.js'
import { toss } from './toss.js'
import p172, { finish as leaning } from './p172.js'
import p173 from './p173.js'
import p174, { finish as curls } from './p174.js'
import p175, { finish as profile } from './p175.js'
import * as shadow176 from './p176.js'
import p177 from './p177.js'
import p178, { finish as turnEar } from './p178.js'
import p179 from './p179.js'
import * as shadow180 from './p180.js'
import p181, { finish as behindPalm } from './p181.js'
import p182, { finish as flinch } from './p182.js'
import * as shadow183 from './p183.js'
import * as shadow184 from './p184.js'
import p185, { finish as nape } from './p185.js'
import p186 from './p186.js'
import p187, { finish as appeal } from './p187.js'
import p188, { finish as covered } from './p188.js'

const p176 = shadow176.default
const p183 = shadow183.default
const p184 = shadow184.default
const p180 = shadow180.default
// Two banks around the upturned board. Keep clear of the rear feet,
// the jug, the horn and the path towards the scrivener.
const seats = [
  [p172, 1441, 874, 1.32, 0.26, 'stand', 1],
  [p173, 1541, 954, 1.29, -1.38, 'lift', 2],
  [p174, 1512, 870, 1.38, -0.79, 'stand', 1],
  [p175, 1394, 946, 1.31, -1.03, 'stand', 1],
  [p176, 1593, 958, 1.23, 0.62, 'stand', 2],
  [p177, 1472, 882, 1.35, 0.626, 'lift', 3],
  [p178, 1436, 852, 1.29, -0.48, 'stand', 0],
  [p179, 1550, 932, 1.21, 0.11, 'kneel', 1],
  [p180, 1637, 955, 1.28, -0.56, 'stand', 3],
  [p181, 1420, 853, 1.32, -0.27, 'stand', 1],
  [p182, 1456, 895, 1.31, -0.32, 'stand', 1],
  [p183, 1566, 854, 1.28, 0.24, 'stand', 1],
  [p184, 1594, 924, 1.27, 0.63, 'stand', 3],
  [p185, 1423, 838, 1.42, -2.49, 'stand', 1],
  [p186, 1511, 890, 1.35, 0.66, 'sit', 1],
  [p187, 1616, 963, 1.32, 0, 'lift', 1],
  [p188, 1416, 875, 1.3, -0.83, 'stand', 1],
]
// The dense row at the left edge of the board was only present in
// the full cast. Leave the two paths around the legs of the table open.
const rear = [
  [listener, 1429, 914, 1.27, 0.88, 'bend', 1],
  [witness, 1491, 897, 1.52, 0.53, 'kneel', 0],
  [dealer, 1444, 902, 1.29, 1.09, 'sit', 2],
  [captive, 1418, 895, 1.51, 0.74, 'bend', 3],
]

function shade(a) {
  const {
    body: { face, arms },
    b,
  } = a
  const { wrist, elbow } = arms[0]
  const aim = new Vector3().fromArray(wrist).sub(new Vector3().fromArray(elbow)).normalize()
  const pos = new Vector3(),
    axis = pos.clone(),
    shift = pos.clone()
  const spin = new Quaternion(),
    frame = new Matrix4()
  a.carry = (d, p, target) => {
    if (d > 0) {
      target.identity()
      return
    }
    frame.multiplyMatrices(b[face.slot], face.frame)
    // The fingertips shield the eyes without crossing the cheek.
    const brace = a.character.braced
    pos
      .set(-0.69, -0.77, 1.077 - 0.045 * brace)
      .multiplyScalar(face.h)
      .applyMatrix4(frame)
    axis.set(0.37, 0.92, -0.095).transformDirection(frame)
    spin.setFromUnitVectors(aim, axis)
    shift.fromArray(p).applyQuaternion(spin)
    target.makeRotationFromQuaternion(spin).setPosition(pos.sub(shift))
  }
}
export function bettors(w, die, root) {
  // The old scatter and the far swimmers share a generator. Each
  // detail level rejects different candidates behind the board.
  for (let i = 0; i < 24; i++) {
    const u = w.r(1391, 1661),
      v = w.r(838, 974)
    if (Math.abs(u - 1483) < 54 && v > 904) continue
    w.r(1.08, 1.65)
    w.r(-2, 2)
  }
  const steps = new Map([
    [p176, [-2.762, -0.525, 1.023, 0.246]],
    [p183, [-2.772, -0.256, -0.108, 0.138]],
    [p184, [-1.895, -0.26, -0.093, 0.41]],
    [p180, [1.281, -0.372, -0.075, 0.355]],
    [p181, [-1.544, -0.73, 1.113, 0.18]],
    [p178, [-1.857, -1.306, 2.327, 0.1]],
    [p172, [-1.486, -2.07, 3.895, 0.51]],
    [p174, [0.86, -0.48, 1.05, 0.33]],
    [p182, [-0.35, -0.48, 1.01, 0.15]],
    [p185, [0.34, -0.89, 2.24, 0.31]],
    [p175, [-0.592, -1.51, 2.21, 0.43]],
    [p187, [-0.418, -1.97, 3.39, 0]],
    [p188, [0.09, -2.263, 4.45, 0.86]],
  ])
  const group = new Map()
  const crowd = (w.cpu ? seats : seats.concat(rear)).map(([role, u, v, s, angle, pose, k]) => {
    const step = steps.get(role)
    const o = person(w, u, v, s, angle, pose, k, step && root.position.y)
    if (step) {
      // Feet are fixed to different shelves. Fold at the pelvis,
      // leaving both soles flat even as the neighbour draws back.
      root.localToWorld(o.position.set(...step))
      o.quaternion.premultiply(root.getWorldQuaternion(new Quaternion()))
      o.actor.restBend = step[3]
    }
    penitent(w, o, role, 21, role.cue)
    const a = o.actor
    group.set(role, a)
    if (!step && w.ground) {
      if (pose === 'sit') a.fitGround = () => seatOnBank(a, w.ground)
      else a.bank = w.ground
      if (pose === 'kneel') kneePads(a, w.ground)
    }
    if (role === dealer) shade(a)
    a.listener = true
    return a
  })
  // Those facing away from the throw read the reaction travelling
  // through the near row instead of twisting back to the table.
  const catcher = group.get(p173),
    thrower = group.get(p177)
  // The jug is mounted later by the scene workshop.
  const mouth = new Vector3(X(1526), base(1526, 974) + 0.49, Z(974))
  const jug = () => w.jugDie ?? mouth
  for (const [role, target] of [
    [p172, group.get(p188)],
    [p173, die],
    [p174, group.get(p185)],
    [p175, group.get(p187)],
    [p176, group.get(p178)],
    [p177, die],
    [p178, group.get(p172)],
    [p179, jug],
    [p180, group.get(p174)],
    [p181, group.get(p178)],
    [p182, group.get(p175)],
    [p183, group.get(p181)],
    [p184, group.get(p181)],
    [p185, group.get(p182)],
    [p186, catcher],
    [p188, group.get(p182)],
    [listener, catcher],
    [witness, catcher],
    [dealer, die],
    [captive, group.get(listener)],
  ]) {
    const a = group.get(role)
    if (a) watch(a, target, a === catcher || a === thrower)
  }
  // The upturned face follows the higher of the two palms.
  const last = group.get(p187)
  const { knuckle, id: i } = last.body.arms[0]
  const palm = new Vector3()
  watch(
    last,
    () =>
      palm
        .fromArray(knuckle)
        .applyMatrix4(last.b[i + 2])
        .applyMatrix4(last.o.matrixWorld),
    false
  )
  appeal(w, last)
  const rim = corner(w, root)
  profile(w, group.get(p175))
  covered(w, group.get(p188))
  stoop(group.get(p188))
  stoop(group.get(p175))
  support(w, root, rim, group.get(p188))
  sword(w, group.get(p188), root)
  curls(w, group.get(p174))
  flinch(w, group.get(p182))
  nape(w, group.get(p185))
  haft(w, group.get(p185))
  for(const role of [shadow176,shadow183,shadow184,shadow180]) {
    const a = group.get(role.default)
    role.finish?.(w, a)
    if (w.flesh && role.finish) stoop(a)
  }
  whisper(group.get(p181), group.get(p178))
  behindPalm(w, group.get(p181))
  turnEar(w, group.get(p178))
  leaning(w, group.get(p172))
  if (w.flesh) for (const role of [p172, p178, p181]) stoop(group.get(role))
  reachDown(w, root, group.get(p172), group.get(p188))
  toss(w, die, catcher, thrower)
  return crowd
}
