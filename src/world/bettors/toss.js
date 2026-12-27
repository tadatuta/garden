import { Vector3, Quaternion, Matrix4, MathUtils } from 'three'
import { pulse } from '../rig.js'
import { accents } from '../chorus.js'

// The fingertips have their own deformation. Find the extreme vertices
// of each finger group once, then only sample those directions per frame.
function palm(a, { finger }) {
  const { position: p, joints: j } = a.o.geometry.attributes
  const indices = new Set()
  for (const x of [-1, -0.45, 0, 0.45, 1])
    for (const z of [-0.78, 0, 0.78]) {
      let high = -Infinity,
        index
      for (let i = 0; i < p.count; i++) {
        if (j.getY(i) !== finger || j.getZ(i) !== 255) continue
        const h = x * p.getX(i) + p.getY(i) + z * p.getZ(i)
        if (h > high) {
          high = h
          index = i
        }
      }
      indices.add(index)
    }
  const points = [...indices].map((i) => new Vector3().fromBufferAttribute(p, i))
  const matrix = new Matrix4(),
    test = new Vector3(),
    tip = new Vector3()
  return function contact() {
    matrix.multiplyMatrices(a.o.matrixWorld, a.b[finger])
    tip.y = -Infinity
    for (const q of points) {
      test.copy(q).applyMatrix4(matrix)
      if (test.y > tip.y) tip.copy(test)
    }
    return tip
  }
}

function holder(a, r) {
  const [left, right] = a.body.arms.map((arm) => palm(a, arm))
  const across = new Vector3(),
    forward = new Vector3(),
    normal = new Vector3()
  const centre = new Vector3(),
    q = new Quaternion(),
    matrix = new Matrix4()
  const contact = { centre, q }
  return function frame() {
    const l = left(),
      h = right()
    across.subVectors(h, l).normalize()
    forward.set(-across.z, 0, across.x).normalize()
    normal.crossVectors(forward, across)
    centre.lerpVectors(l, h, 0.5).addScaledVector(normal, r)
    q.setFromRotationMatrix(matrix.makeBasis(across, normal, forward))
    return contact
  }
}

// Times relative to the first throw. Open halfway across the table.
const tosses = [
  [0, 1.49],
  [5.12, 6.57],
  [11.68, 13.22],
  [15, 16.42],
]
const offset = 0.529
export const catches = tosses.map(([, end]) => end - offset)
export function toss(w, die, a, b) {
  const extent = die.scale.x * 0.5015
  const pair = [holder(a, extent), holder(b, extent)]
  const spin = new Quaternion()
  const axes = [
    [1, 0.48, 0.23],
    [-0.73, 0.19, -1],
    [1, -0.41, -0.39],
    [-0.92, -0.22, 0.61],
  ].map((p) => new Vector3(...p).normalize())
  const caught = accents(w, 'catch', die, 21, catches)
  // Soften the catch through both elbows, then dip just before release.
  // The wrists retain their spacing throughout so the die has two supports.
  for (const [side, actor] of [a, b].entries())
    actor.burden = (time) => {
      const u = (time + offset) % 21
      let bend = 0,
        track = 0
      for (const [i, [begin, end]] of tosses.entries()) {
        const release = ((u - begin + 21.7) % 21) - 0.7
        if (i % 2 === side) bend += pulse(release, -0.61, -0.22, -0.18, 0.05) * 0.082
        else bend += pulse(u - end, -0.021, 0.107, 0.167, 0.631) * 0.102
        track += pulse(release, -0.287, 0.44, end - begin - 0.44, end - begin + 0.25)
      }
      return { bend, track }
    }
  // Evaluate after the hands, including the last adjustments for clearance.
  w.throwDie = (time) => {
    const t = (time + offset) % 21
    let i = 0
    while (i < 3 && t >= tosses[i + 1][0]) i++
    const [begin, end] = tosses[i]
    const flight = end - begin
    const v = Math.min(1, (t - begin) / flight)
    const source = pair[i % 2](),
      dest = pair[(i + 1) % 2]()
    die.position.lerpVectors(source.centre, dest.centre, v)
    die.position.y += 4.905 * flight * flight * v * (1 - v)
    const blend = MathUtils.smootherstep(v, 0, 1)
    // Angular momentum is nearly constant in flight. Round the ends
    // where the fingertips impart spin and catch the descending edge.
    const ramp = 0.08
    const edge = Math.min(v, 1 - v)
    const half = (edge < ramp ? (edge * edge) / (2 * ramp) : edge - ramp / 2) / (1 - ramp)
    spin.setFromAxisAngle(axes[i], Math.PI * 2 * (v < 0.5 ? half : 1 - half))
    die.quaternion.slerpQuaternions(source.q, dest.q, blend).multiply(spin)
    caught(time)
  }
}
