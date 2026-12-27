import { MathUtils, Matrix4, Vector3 } from 'three'
import { plant } from '../acting.js'
import { pulse } from '../rig.js'

export function palm(axis, normal, point) {
  const y = new Vector3(...axis).normalize()
  const x = new Vector3().crossVectors(y, new Vector3(...normal)).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(...point)
}

// A steep bend about the hips needs the upper back to follow the
// shoulders. The default standing mesh distributes flex by ring index,
// but the closely spaced clavicle rings must move with the rib cage.
export function stoop(a) {
  const { pelvis, dip, theta } = a.body
  const g = a.o.geometry
  const j = g.attributes.joints.clone()
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = j.getX(i),
      v = j.getY(i)
    if (u < 1 || u > 2 || v < 1 || v > 3) continue
    const h = (p.getY(i) - pelvis) * Math.cos(theta) + p.getZ(i) * Math.sin(theta) - p.getX(i) * dip
    if (h < 0.04 || h > 0.55) continue
    j.setXYZ(i, 1, 2, Math.round(255 * MathUtils.smoothstep(h, 0.045, 0.341)))
  }
  g.setAttribute('joints', j)
}

// The grip on the rim stays in the board's frame while the cheek
// settles onto the other hand. Replant both after crowd clearance.
export function support(w, root, rim, a) {
  const {
    b,
    body: { face, arms },
  } = a
  a.o.updateMatrix()
  const toLocal = a.o.matrix.clone().invert().multiply(root.matrixWorld)
  const ledge = toLocal.clone().multiply(rim)
  const elbow = [
    [-0.33, -1, 0.27],
    [1, -0.64, -0.37],
  ]
  const bind = arms.map(({ wrist, elbow, d }) => {
    const along = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
    const skin = new Vector3(-d, 0, 0.18).applyAxisAngle(along, -0.07 * d)
    return palm(along, skin, wrist)
  })
  const inverse = bind.map((m) => m.clone().invert())
  const ear = palm(
    [-0.06, 0.96, -0.29],
    [0.86, -0.07, -0.51],
    [-0.907 * face.h, -1.037 * face.h, 0.573 * face.h]
  )
  const grip = palm([0.07, -0.25, 0.949], [0, -1, -0.16], [-0.047, 0.0924, -0.038])
  const follow = new Matrix4(),
    roll = new Matrix4(),
    shift = new Matrix4()
  const [period, at] = a.character.cue
  const wrists = [new Matrix4(), new Matrix4()]
  function pose(t) {
    const d = (t % period) - at
    const pressure = pulse(d, -0.37, -0.089, 0.21, 1.19)
    wrists[0].multiplyMatrices(b[face.slot], face.frame).multiply(ear).multiply(inverse[0])
    wrists[1].multiplyMatrices(ledge, grip).multiply(inverse[1])
    // Correct the scale of the world-space support so that it can
    // turn the hand but cannot resize the fingers.
    const hand = wrists[1]
    follow.extractRotation(hand)
    const wv = point.fromArray(arms[1].wrist).applyMatrix4(hand)
    hand.copy(follow).setPosition(wv.sub(arm.fromArray(arms[1].wrist).applyMatrix4(follow)))
    for (let i = 0; i < 2; i++) {
      const { shoulder, elbow: mid, wrist, id, finger } = arms[i]
      const target = b[id + 2].copy(wrists[i])
      plant(b, id, shoulder, mid, wrist, b[2], target, elbow[i])
      const bend = i ? 0.29 + 0.011 * pressure : 0.124 + 0.006 * pressure
      roll.makeRotationX(bend)
      shift.makeTranslation(0, -0.079, 0)
      b[finger]
        .makeTranslation(0, 0.079, 0)
        .multiply(roll)
        .multiply(shift)
        .premultiply(bind[i])
        .multiply(inverse[i])
        .premultiply(target)
    }
  }
  const point = new Vector3(),
    arm = new Vector3()
  const play = a.update
  a.update = (actor, t, eye, distance) => {
    play(actor, t, eye, distance)
    pose(t)
  }
  ;(w.afterHands ??= []).push(pose)
}
