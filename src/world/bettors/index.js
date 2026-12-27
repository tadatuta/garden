import { Matrix4, Quaternion, Vector3 } from 'three'
import listener from './listener.js'
import witness from './witness.js'
import dealer from './dealer.js'
import captive from './captive.js'
import { person } from '../people.js'
import { penitent } from '../costume.js'
import { pulse } from '../rig.js'
import { toss } from './toss.js'
import p172 from './p172.js'
import p173 from './p173.js'
import p174 from './p174.js'
import p175 from './p175.js'
import p176 from './p176.js'
import p177 from './p177.js'
import p178 from './p178.js'
import p179 from './p179.js'
import p180 from './p180.js'
import p181 from './p181.js'
import p182 from './p182.js'
import p183 from './p183.js'
import p184 from './p184.js'
import p185 from './p185.js'
import p186 from './p186.js'
import p187 from './p187.js'
import p188 from './p188.js'

// Two banks around the upturned board. Keep clear of the rear feet,
// the jug, the horn and the path towards the scrivener.
const seats = [
  [p172, 1441, 874, 1.27, 0.64, 'sit', 1],
  [p173, 1541, 954, 1.29, -1.38, 'lift', 2],
  [p174, 1512, 870, 1.24, -0.51, 'bend', 3],
  [p175, 1404, 942, 1.39, 0.55, 'stand', 1],
  [p176, 1593, 958, 1.22, -0.48, 'sit', 2],
  [p177, 1472, 882, 1.35, 0.626, 'lift', 3],
  [p178, 1436, 852, 1.54, 0.84, 'bend', 0],
  [p179, 1550, 932, 1.21, 0.11, 'kneel', 1],
  [p180, 1637, 955, 1.49, -1.34, 'sit', 3],
  [p181, 1413, 853, 1.4, 1.16, 'bend', 1],
  [p182, 1456, 895, 1.35, 1.27, 'kneel', 2],
  [p183, 1566, 854, 1.47, -0.75, 'lift', 1],
  [p184, 1594, 924, 1.51, 0.15, 'kneel', 3],
  [p185, 1423, 838, 1.38, 0.17, 'stand', 0],
  [p186, 1511, 890, 1.35, 0.66, 'sit', 1],
  [p187, 1616, 963, 1.27, 0.41, 'lift', 2],
  [p188, 1416, 875, 1.34, 0.91, 'bend', 3],
]
// The dense row at the left edge of the board was only present in
// the full cast. Leave the two paths around the legs of the table open.
const rear = [
  [listener, 1429, 914, 1.27, 0.88, 'bend', 1],
  [witness, 1491, 897, 1.52, 0.53, 'kneel', 0],
  [dealer, 1444, 902, 1.29, 1.09, 'sit', 2],
  [captive, 1418, 895, 1.51, 0.74, 'bend', 3],
]

// Follow the second throw in toss.js, measured from its catch at 6.041 s.
const reactions = new Map([
  [
    p172,
    (t) => {
      const flight = pulse(t, -1.24, -0.76, -0.29, 0.26)
      const after = pulse(t, 0.27, 0.66, 1.08, 1.92)
      return {
        yaw: 0.09 * flight,
        pitch: -0.064 * flight + 0.048 * after,
        fix: 0.52 * flight,
        smile: -0.17 * after,
        breath: 0.25 * after,
      }
    },
  ],
  [
    p173,
    (t) => {
      const brace = pulse(t, -0.68, -0.36, 0.04, 0.43)
      const release = pulse(t, 0.18, 0.47, 0.72, 1.36)
      const track = pulse(t, -0.95, -0.48, 0.04, 0.56)
      return {
        fix: 0.32 * track,
        squint: 0.11 * track,
        brow: -0.25 * brace,
        smile: 0.16 * release,
        breath: 0.23 * release - 0.19 * brace,
      }
    },
  ],
  [
    p174,
    (t) => {
      const wince = pulse(t, 0.09, 0.34, 0.49, 1.04)
      const breath = pulse(t, 0.61, 0.98, 1.24, 1.89)
      return {
        pitch: 0.039 * wince,
        fix: 0.43 * pulse(t, 0.09, 0.59, 0.92, 1.57),
        brow: -0.24 * wince,
        smile: -0.19 * wince,
        breath: 0.32 * breath,
      }
    },
  ],
  [
    p177,
    (t) => {
      const send = pulse(t, -1.94, -1.61, -1.42, -0.96)
      const watch = pulse(t, -0.98, -0.49, 0.12, 0.76)
      return {
        fix: 0.38 * watch,
        brow: 0.21 * watch,
        smile: -0.18 * send,
        breath: 0.24 * send - 0.15 * watch,
      }
    },
  ],
])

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
export function bettors(w, die) {
  // The old scatter and the far swimmers share a generator. Each
  // detail level rejects different candidates behind the board.
  for (let i = 0; i < 24; i++) {
    const u = w.r(1391, 1661),
      v = w.r(838, 974)
    if (Math.abs(u - 1483) < 54 && v > 904) continue
    w.r(1.08, 1.65)
    w.r(-2, 2)
  }
  const crowd = (w.cpu ? seats : seats.concat(rear)).map(([role, u, v, s, angle, pose, k]) => {
    const o = person(w, u, v, s, angle, pose, k)
    penitent(w, o, role, 21, role.cue)
    const a = o.actor
    a.bank = w.ground
    if (role === dealer) shade(a)
    const react = reactions.get(role)
    if (react) a.study = (t) => react((t % 21) - 6.041)
    a.listener = true
    return a
  })
  const [watcher, catcher, onlooker, , , thrower] = crowd
  // The second throw goes from the left bank to the right. Read the catcher after the landing.
  for (const a of [watcher, catcher, thrower]) a.focusTarget = die
  onlooker.focusTarget = catcher
  toss(w, die, catcher, thrower)
  return crowd
}
