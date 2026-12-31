// The same cues drive the native portrait in Garden/Source/Garden/Portrait.h.
// Eyes lead head turns. Both targets are world positions, including a loose fruit.
import { Vector3, Matrix4, Euler, MathUtils } from 'three'
import { expression } from '../../../src/world/acting.js'
import { blink, pulse } from '../../../src/world/rig.js'
const { lerp, clamp, smootherstep: ease } = MathUtils
const axis = new Vector3(),
  parent = new Matrix4(),
  inverse = new Matrix4(),
  rot = new Euler(0, 0, 0, 'YXZ')
const rest = new Matrix4(),
  pivot = new Vector3(),
  eyePoint = new Vector3(),
  offset = new Vector3()

export function faceSignals(sinceCall = Infinity, waiting = false) {
  return [0, 1].map((index) => {
    const t = sinceCall - index * 0.173
    const hold = waiting ? 0.92 : 0
    return {
      eyes: Math.max(hold, pulse(t, 0.025, 0.137, 1.15, 1.59)),
      head: Math.max(hold, pulse(t, 0.126, 0.51, 1.24, 2.06)),
    }
  })
}
function angles(target) {
  axis.copy(target).applyMatrix4(inverse).sub(eyePoint)
  return [
    clamp(Math.atan2(axis.x, axis.z), -1.15, 1.15),
    clamp(-Math.atan2(axis.y, Math.hypot(axis.x, axis.z)), -0.45, 1.15),
  ]
}
export function portray(pair, time, attention, eye, seconds, miss, impact, fruit) {
  for (const a of pair) {
    const { face } = a.body
    a.eyePoint ??= new Vector3()
    a.eyePoint.fromArray(face.origin).applyMatrix4(a.b[2]).applyMatrix4(a.o.matrixWorld)
  }
  for (const [i, a] of pair.entries()) {
    const {
      body: { face },
      o,
      b,
    } = a
    const { origin, frame } = face
    const watch = typeof attention === 'number' ? { eyes: attention, head: attention } : attention[i]
    const lag = i === 0 ? 0.16 : 0
    const t = time - lag
    const breath = Math.sin(seconds * 2.4 + 2 * i)
    const focus = pulse(t, 2.14, 2.99, 4.02, 4.85) + (miss ? 0 : ease(t, 5.91, 6.87))
    const recoil = impact ? pulse(time - impact / 60, i === 0 ? 0.097 : 0.028, 0.19, 0.253, 0.59) : 0
    const smile = miss
      ? -0.14 * pulse(t, 3.75, 4.41, 5.14, 6.2)
      : 0.62 * pulse(time - (i === 0 ? 0.42 : 0), 3.71, 4.36, 5.25, 6.21)
    const nod = (i === 0 ? 0.093 : -0.06) * pulse(time - (i === 0 ? 0.32 : 0), 3.98, 4.36, 4.56, 5.14)
    parent.multiplyMatrices(o.matrixWorld, b[2])
    inverse.copy(parent).invert()
    eyePoint.fromArray(origin)
    const [peerY, peerP] = angles(pair[1 - i].eyePoint)
    const [ballY, ballP] = angles(fruit)
    const [camY, camP] = angles(eye)
    const y = lerp(peerY, ballY, focus),
      p = lerp(peerP, ballP, focus)
    const turn = 0.84 * lerp(y, camY, watch.head) + 0.024 * breath
    const pitch = 0.78 * lerp(p, camP, watch.head) + nod - 0.082 * recoil + 0.018 * breath
    const gazeX = clamp((lerp(y, camY, watch.eyes) - turn) * 2.55, -1, 1)
    const gazeY = clamp((pitch - lerp(p, camP, watch.eyes)) * 2.5, -1, 1)
    const tilt = (i === 0 ? -1 : 1) * (0.022 * breath + 0.076 * smile + 0.043 * watch.head)
    // Rotate the neutral portrait around the neck, keeping its bind twist separate.
    pivot.set(origin[0], origin[1] - 0.108, origin[2] - 0.018)
    rest.extractRotation(frame).transpose()
    b[3].makeRotationFromEuler(rot.set(pitch, turn, tilt, 'YXZ')).multiply(rest)
    offset.copy(pivot).applyMatrix4(b[3]).negate().add(pivot)
    b[3].setPosition(offset).premultiply(b[2])
    const shut = Math.max(blink(seconds, i === 0 ? 4 : 9), 0.84 * recoil)
    const surprise = 0.38 * watch.eyes + 0.6 * recoil
    expression(
      b,
      face,
      shut,
      gazeX,
      gazeY,
      surprise,
      smile,
      0.18 * watch.head + 0.52 * recoil + 0.05 * (1 + breath),
      0.045 * (1 + breath) + Math.max(0, smile) * 0.14,
      (i === 0 ? -1 : 1) * (0.13 + 0.2 * smile)
    )
    a.expression = { shut, gazeX, gazeY, smile, surprise, turn, pitch, tilt, recoil }
  }
}
