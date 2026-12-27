import assert from 'node:assert/strict'
import { partition, surface } from './mesh-contact.mjs'
import { mounted, position, parts, joints } from './mounted.mjs'
import { grey } from '../src/world/procession/grey.js'
const { cpu, w, root, walker, seat, feet, ears, pose, events, error } = mounted(
  grey,
  1515,
  0.78,
  (rider, walker, harness, mouth) => [
    ['argentBreath', rider.mouth],
    ['vambrace', rider.metal],
    ['bitRing', harness],
    ['greyBreath', mouth],
    ['amberTouch', walker.hand],
    ['amberBreath', walker.mouth],
  ]
)
const group = parts(root)
// Actor IDs stay fixed when two pairs trade places behind the horse.
const neighbours = [
  ...w.cast.filter((a) => a.u >= 1492 && a.u <= 1544).flatMap((a) => parts(a.o, a.b)),
  ...parts(w.scene.getObjectByName('Чёрное знамя')),
]
// The only allowed contacts inside this group are anatomical joints,
// the grip, the two attachment points of the rein, and the saddle.
const { connections, connect } = joints(group)
const torso = 'Кираса, спина и набедренные пластины'
const back = 'Корпус, грива и сбруя'
const clasp = 'Петля у угла рта'
const strap = 'Повод дальней руки'
connect(back, 'Глаза и морда', ...ears.map((o) => o.name), clasp, 'Четыре опорные ноги', 'Хвост', torso)
connect('Глаза и морда', clasp)
connect(strap, clasp, 'Дальняя латная кисть')
connect(
  torso,
  'Наголовье, лицо и горжет',
  'Ближний наплечник',
  'Дальний наплечник',
  'Бёдра, поножи и стремена'
)
connect('Ближний наруч', 'Ближний наплечник', 'Ближняя латная кисть')
connect('Дальний наруч', 'Дальний наплечник', 'Дальняя латная кисть')
connect('Ближняя латная кисть', 'Светлая изогнутая деталь')
connect(
  'Согнутый корпус и затылок',
  'Золотистый профиль',
  'Плечо и согнутая ближняя рука',
  'Дальняя рука у бедра',
  'Опоры под согнутым корпусом'
)
connect('Золотистый профиль', 'Нижняя губа')
connect('Плечо и согнутая ближняя рука', 'Собирающиеся пальцы')
connect('Дальняя рука у бедра', 'Дальняя кисть')
// Each pair of thighs shares a mesh. Test left and right independently.
const sockets = []
for (const [legs, hip] of [
  ['Бёдра, поножи и стремена', torso],
  ['Опоры под согнутым корпусом', 'Согнутый корпус и затылок'],
]) {
  const pelvis = group.find((o) => o.name === hip)
  for (const side of [-1, 1]) {
    const leg = surface(root.getObjectByName(legs), null, (a, b, c) => side * (a.z + b.z + c.z) > 0)
    leg.skin()
    partition(leg)
    sockets.push((t) => {
      leg.skin()
      assert(pelvis.hit(leg), [legs, side, t])
    })
  }
}
const phases = [
  0, 0.73, 2.13, 3.57, 4.3, 5.67, 6.52, 7.24, 8.33, 9.47, 10.66, 11.37, 11.65, 12.26, 13.13, 14.64, 15.69,
  16.19, 16.58, 16.74, 16.91, 17.28, 17.82, 18.14, 18.69, 19.22, 19.65, 19.81, 20.15, 20.4, 21.8,
]
let checks = 0
for (const t of phases) {
  pose(t, true)
  for (const p of [...group, ...neighbours]) p.skin()
  for (const socket of sockets) socket(t)
  for (const [i, a] of group.entries()) {
    for (const b of [...group.slice(i + 1), ...neighbours]) {
      const hit = a.hit(b)
      const join = connections.get(a)?.has(b) || connections.get(b)?.has(a)
      assert(Boolean(hit) === Boolean(join), [a.name, b.name, t, hit?.point.toArray()])
      if (hit && a.name === back && b.name === torso) assert(hit.point.distanceTo(position(seat)) < 0.075)
      checks++
    }
    const pads =
      a.name === 'Четыре опорные ноги'
        ? feet
        : a.name === 'Опоры под согнутым корпусом'
          ? walker.feet
          : null
    if (pads) {
      assert(a.box.min.y >= 1.5645, a.name)
      for (const pad of pads) {
        const at = position(pad)
        const touches = a.points.some(
          (p) => Math.abs(p.y - at.y) < 0.002 && Math.hypot(p.x - at.x, p.z - at.z) < 0.056
        )
        assert(touches, [a.name, pad.name, t])
      }
    }
  }
}
console.log({ cpu, events, checks, phases: phases.length, error })
