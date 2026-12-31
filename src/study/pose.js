import * as T from 'three'
import { pulse } from '../world/rig.js'

// GLTFLoader escapes punctuation in bone names. Match semantic joints,
// never the ordinal of a joint in a particular skin.
const clean = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '')
const X = new T.Vector3(1, 0, 0)
const Y = new T.Vector3(0, 1, 0)
const vector = (x, y, z) => new T.Vector3(x, y, z).normalize()
const position = (bone) => bone.getWorldPosition(new T.Vector3())

// Retarget in world space. Keep both bind poses and all translations.
// The second direction sets the roll of the palm from its knuckles.
function frame(axis, across) {
  const side = across.clone().addScaledVector(axis, -axis.dot(across)).normalize()
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(axis, side, new T.Vector3().crossVectors(axis, side))
  )
}
function aim(a, b, direction, roll) {
  const axis = position(b).sub(position(a)).normalize()
  const turn = roll
    ? frame(direction, roll.target).multiply(frame(axis, roll.source).invert())
    : new T.Quaternion().setFromUnitVectors(axis, direction)
  const parent = a.parent.getWorldQuaternion(new T.Quaternion())
  a.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
}
export function adapt(root) {
  const bones = new Map(),
    expressions = []
  const used = new Set()
  let triangles = 0,
    parts = 0
  root.traverse((o) => {
    if (o.isBone) bones.set(clean(o.name), o)
    if (!o.isSkinnedMesh) return
    parts++
    triangles += o.geometry.index.count / 3
    for (const [name, i] of Object.entries(o.morphTargetDictionary ?? {})) {
      const key = clean(name).replace(/^ak[0-9]+/, '')
      used.add(key)
      expressions.push([o.morphTargetInfluences, i, key])
    }
  })
  const joint = (mh, rb) => {
    const b = bones.get('mixamorig' + clean(mh)) ?? bones.get('bip01' + clean(rb))
    if (!b) throw new Error('Нет сустава ' + mh)
    return b
  }
  const head = joint('Head', 'Head'),
    neck = joint('Neck', 'Neck'),
    spine = joint('Spine2', 'Spine2')
  const arms = [-1, 1].map((side) => {
    const name = side === 1 ? 'Left' : 'Right'
    const get = (a, b) => joint(name + a, name[0] + b)
    return {
      side,
      arm: get('Arm', 'UpperArm'),
      fore: get('ForeArm', 'Forearm'),
      hand: get('Hand', 'Hand'),
      index: get('HandIndex1', 'Finger1'),
      pinky: get('HandPinky1', 'Finger4'),
      middle: get('HandMiddle1', 'Finger2'),
      curl: ['Ring', 'Pinky'].map((f, i) => [
        get('Hand' + f + '1', 'Finger' + (i + 3)),
        get('Hand' + f + '2', 'Finger' + (i + 3) + '1'),
        get('Hand' + f + '3', 'Finger' + (i + 3) + '2'),
      ]),
    }
  })
  const rest = [...bones.values()].map((b) => [b, b.quaternion.clone()])
  function rotate(b, axis, amount) {
    const q = b.getWorldQuaternion(new T.Quaternion()).invert()
    b.rotateOnAxis(axis.clone().applyQuaternion(q), amount)
  }
  function play(time) {
    for (const [bone, q] of rest) bone.quaternion.copy(q)
    // Same timing as the raised hand and two glances in creator.js.
    const t = time % 13,
      lift = pulse(t, 0.61, 2.37, 3.78, 5.97),
      bow = pulse(t, 2.62, 3.49, 3.87, 5.68)
    const turn = 0.34 * pulse(t, 0.97, 1.78, 2.97, 4.32) - 0.39 * pulse(t, 4.16, 5.02, 7.36, 9.44)
    const breath = Math.sin((6 * Math.PI * t) / 13)
    rotate(spine, X, -0.015 * breath)
    rotate(spine, Y, 0.21 * turn)
    rotate(neck, Y, 0.24 * turn)
    rotate(head, Y, turn * 0.65)
    rotate(head, X, 0.027 + 0.15 * bow + 0.024 * breath)
    for (const { side: s, arm, fore, hand, middle, index, pinky, curl } of arms) {
      const a = s === -1 ? lift : 0
      aim(arm, fore, vector(s * (0.2 + 0.07 * a), -1, 0.05 + 0.45 * a))
      // Move the palm along an arc. Carry the axis across the knuckles
      // up with it, then turn the palm out. A linear blend between
      // opposite directions used to snap the wrist in mid-gesture.
      const angle = 0.29 + 2.77 * a
      const tilt = 1.24 * a
      const axis = vector(-s * (0.02 + 0.17 * a), -Math.cos(angle), Math.sin(angle))
      const side = vector(
        -s * Math.sin(tilt),
        Math.sin(angle) * Math.cos(tilt),
        Math.cos(angle) * Math.cos(tilt)
      )
      const foreAngle = 0.37 + 1.86 * a
      const target = vector(-s * (0.05 + 0.45 * a), -Math.cos(foreAngle), Math.sin(foreAngle))
      aim(fore, hand, target, { source: position(index).sub(position(pinky)), target: side })
      aim(hand, middle, axis, { source: position(index).sub(position(pinky)), target: side })
      const across = position(index).sub(position(pinky)).normalize()
      if (s === -1) {
        // Close the gap between the two raised fingers.
        const normal = axis.clone().cross(across).normalize()
        rotate(index, normal, -0.064 * a)
        rotate(middle, normal, 0.065 * a)
      }
      for (const [i, finger] of curl.entries()) {
        const bend = -s * (0.12 + a * (0.56 + i * 0.095))
        for (const b of finger) rotate(b, across, bend)
      }
    }
    const blink = Math.max(
      ...[3.26, 7.4, 10.82].map((at) => pulse(t, at - 0.13, at, at + 0.04, at + 0.23))
    )
    const speak = pulse(t, 1.05, 2.58, 4.36, 5.86)
    for (const [target, i, key] of expressions) {
      if (key.startsWith('eyeblink')) target[i] = blink
      if (key === 'jawopen') target[i] = 0.115 * speak
      if (key.startsWith('browinnerup')) target[i] = 0.24 * lift
      if (key.startsWith('mouthsmile')) target[i] = 0.16 * pulse(t, 6, 7, 8, 10)
    }
    root.updateMatrixWorld(true)
  }
  return { play, head, neck, hand: arms[0].hand, stats: [triangles, bones.size, used.size, parts] }
}
