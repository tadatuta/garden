import assert from 'node:assert/strict'
import { mounted, position, parts, joints } from './mounted.mjs'
import { partition, surface } from './mesh-contact.mjs'
import { cinder } from '../src/world/procession/cinder.js'
import { grey } from '../src/world/procession/grey.js'

const { cpu, w, root, walker, seat, feet, ears, pose, events, error } = mounted(
  cinder,
  1569,
  0.855,
  (rider, walker, harness, mouth) => [
    ['emberGrunt', rider.mouth],
    ['emberCuff', rider.metal],
    ['coalLeather', harness],
    ['coalSnort', mouth],
    ['copperCry', walker.mouth],
    ['copperPalm', walker.hand],
  ]
)
// The immobile feet are merged for drawing. Separate the rings of the
// foot and each subsequent toe and nail to catch any floating detail.
for (const marker of walker.feet) {
  const foot = marker.parent
  const mesh = surface(foot)
  mesh.skin()
  const components = []
  let last = -1
  const indices = foot.geometry.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (Math.min(a, b, c) > last) components.push({ tris: [], skin() {} })
    components.at(-1).tris.push(mesh.tris[i / 3])
    last = Math.max(last, a, b, c)
  }
  assert.equal(components.length, 11, marker.name)
  for (const p of components) p.hit = partition(p)
  const sole = components[0]
  for (let i = 1; i < components.length; i += 2) {
    const toe = components[i]
    assert(sole.hit(toe), [marker.name, 'toe', (i + 1) / 2])
    assert(toe.hit(components[i + 1]), [marker.name, 'nail', (i + 1) / 2])
  }
}
const group = parts(root)
const west = grey(w)
pose(0, true)
const neighbours = [
  ...w.cast.slice(9).flatMap((a) => parts(a.o, a.b)),
  ...parts(west.walker.root),
  ...parts(w.scene.getObjectByName('Чёрное знамя')),
]
const { connections, connect } = joints(group)
// Only anatomical joints, the grip, tack and the seat should touch.
const back = 'Вороная шкура и грива',
  saddle = 'Седло и подпруга вороного'
const halter = 'Налобник и удила вороного',
  clasp = 'Петля у угла рта'
const coat = 'Тёмный кафтан и плечи всадника',
  hood = 'Воронёное наголовье тёмного всадника'
const face = 'Лицо тёмного всадника',
  legs = 'Посадка тёмного всадника, колено и поножи'
const mare = 'Четыре ноги вороного'
connect(
  back,
  saddle,
  mare,
  'Низкий хвост вороного',
  halter,
  'Губы вороного',
  ...ears.map((o) => o.name),
  clasp,
  'Ближнее веко вороного',
  'Дальнее веко вороного',
  'Ближняя ноздря вороного',
  'Дальняя ноздря вороного'
)
connect(clasp, halter, 'Губы вороного', 'Повод дальней руки')
connect('Повод дальней руки', 'Тёмный всадник, дальний палец 3')
connect(saddle, coat)
connect(coat, face, legs)
connect(face, hood, 'Глаза и веки тёмного всадника')
const copper = (n) => 'Медный отблеск · ' + n
connect(copper('корпус'), copper('профиль'))
connect(copper('профиль'), copper('нижняя губа'))
// Both thumb pads extend to the wrist. Test the base separately so
// a fingertip crossing the forearm cannot pass as a normal hand joint.
const wrists = new Map()
const supports = new Map([[mare, feet]])
for (const near of [true, false]) {
  const label = near ? 'Ближний' : 'Дальний',
    finger = label.toLowerCase(),
    side = near ? 'ближняя' : 'дальняя'
  const sleeve = label + ' рукав тёмного всадника',
    cuff = label + ' тёмный наруч'
  const hand = (near ? 'Ближняя' : 'Дальняя') + ' кисть тёмного всадника'
  connect(coat, sleeve)
  connect(sleeve, cuff)
  connect(cuff, hand)
  const arm = copper(near ? 'согнутая рука' : 'дальняя рука')
  const palm = copper(near ? 'поднятая ладонь' : 'дальняя ладонь')
  const leg = copper(side + ' опора')
  supports.set(leg, [walker.feet[near ? 0 : 1]])
  connect(copper('корпус'), arm, leg)
  connect(copper('профиль'), copper(finger + ' глаз'))
  connect(arm, palm, copper(finger + ' большой палец'))
  wrists.set(copper(finger + ' большой палец'), [arm, root.getObjectByName(palm)])
  connect(palm, copper(finger + ' большой палец'))
  for (let j = 1; j <= 4; j++) {
    connect(hand, 'Тёмный всадник, ' + finger + ' палец ' + j)
    connect(palm, copper(finger + ' палец ' + (j + 1)))
  }
}
const phases = [
  0, 0.68, 1.36, 1.95, 2.65, 3.3, 3.59, 3.9, 4.21, 4.4, 4.6, 4.79, 5.15, 5.87, 6.2, 6.68, 7.24, 7.51,
  7.83, 8.46, 10.8, 11.6, 12.27, 13.33, 14.52, 15.68, 16.16, 16.5, 17.8, 19.01, 20.25, 21.8,
]
let checks = 0
const failures = new Map()
for (const t of phases) {
  pose(t, true)
  for (const p of [...group, ...neighbours]) p.skin()
  for (const [i, a] of group.entries()) {
    for (const b of [...group.slice(i + 1), ...neighbours]) {
      const hit = a.hit(b)
      const link = connections.get(a)?.has(b) || connections.get(b)?.has(a)
      checks++
      if (Boolean(hit) !== Boolean(link)) {
        const label = a.name + ' / ' + b.name + ' ' + (hit ? 'collision' : 'gap')
        if (!failures.has(label)) failures.set(label, [t, hit?.point.toArray()])
      }
      const wrist = wrists.get(b.name)
      if (hit && wrist && a.name === wrist[0])
        assert(hit.point.distanceTo(position(wrist[1])) < 0.026, [t, 'thumb pad', b.name])
      if (hit && a.name === saddle && b.name === coat)
        assert(hit.point.distanceTo(position(seat)) < 0.075, [t, 'saddle'])
    }
    if (!supports.has(a.name)) continue
    assert(a.box.min.y >= 1.5645, [a.name, a.box.min.y])
    for (const foot of supports.get(a.name)) {
      const at = position(foot)
      assert(
        a.points.some((p) => Math.abs(p.y - at.y) < 0.002 && Math.hypot(p.x - at.x, p.z - at.z) < 0.056),
        foot.name
      )
    }
  }
}
assert.deepEqual(failures, new Map())
console.log({ cpu, checks, phases: phases.length, events, error })
