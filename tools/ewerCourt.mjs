import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { ewerCourt } from '../src/world/ewerCourt.js'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { scene: new T.Scene(), cpu, ground, paints: [], animate: [], block() {} }
  const root = ewerCourt(w)
  const paired = (label) => root.children.filter((o) => o.name === label)
  const body = root.getObjectByName('Лицо в горле кувшина')
  const step = (t) => {
    for (const f of w.animate) f(t)
    root.updateMatrixWorld()
  }
  const end = (o, length) => new T.Vector3(0, length, 0).applyMatrix4(o.matrix)
  const pins = []
  for (const [a, b, len] of [
    ['Плечо', 'Предплечье', 0.289],
    ['Бедро', 'Голень', 0.423],
  ]) {
    for (let i = 0; i < 2; i++) {
      const first = paired(a)[i],
        second = paired(b)[i]
      pins.push({ first, second, len })
    }
  }
  step(0)
  for (const p of pins) p.pin = end(p.second, p.len)
  const initial = body.matrix.clone()
  let top = 0
  const v = new T.Vector3()
  for (let i = 0; i <= 504; i++) {
    step(i / 30)
    top = Math.max(top, body.position.y)
    for (const { first, second, len, pin } of pins) {
      assert(end(first, len).distanceTo(second.position) < 1e-6)
      assert(end(second, len).distanceTo(pin) < 1e-6, second.name + ' leaves rung')
      for (const bone of [first, second]) {
        const pos = bone.geometry.attributes.position
        for (let j = 0; j < pos.count; j++) {
          v.fromBufferAttribute(pos, j).applyMatrix4(bone.matrix)
          assert(Math.hypot(v.x, v.z) < 0.51, 'limb outside neck')
        }
      }
    }
  }
  assert(top > 3.28 && initial.equals(body.matrix))
  w.motion = 'still'
  step(5.4)
  assert(initial.equals(body.matrix))
  console.log(cpu ? 'lite' : 'full', 'all four supports held over 505 samples')
}
