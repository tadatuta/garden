import * as T from 'three'
import { X, Z } from '../world/map.js'
import { earMachine } from './pinna.js'
import { ossuary } from './ossuary.js'

// Bring the radial side of the wrist up. Close the phalanges around
// the shaft while leaving room for the opposing thumb.
const grip = (i) => ({ armR: [-6 + 12 * Math.sin(i * 4.1), 17, 94, 3, 0.91], pronationR: 32 })
function pike(man) {
  const joint = (name) => man.userData.joint('RightHand' + name)
  const axis = joint('Index2').sub(joint('Pinky2')).normalize()
  const point = joint('Middle2').lerp(joint('MiddleEnd'), 0.5)
  const staff = new T.Group()
  const oak = new T.MeshStandardMaterial({ color: 0x593922 }),
    iron = new T.MeshStandardMaterial({ color: 0xb99462, metalness: 0.35 })
  const scale = man.userData.height || 1.48
  const shaft = new T.Mesh(new T.CylinderGeometry(scale * 0.005, scale * 0.008, scale * 1.64, 10), oak)
  shaft.position.y = scale * 0.29
  const steel = new T.Mesh(new T.OctahedronGeometry(0.061), iron)
  steel.position.y = scale * 1.16
  steel.scale.y = 3.5
  staff.add(shaft, steel)
  staff.position.copy(point)
  staff.name = 'Копьё'
  staff.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
  // Preserve the fitted grip as the wrist moves with the rib cage.
  const socket = man.userData.attach('RightHand', new T.Group())
  socket.attach(staff)
}

export function siege(ctx) {
  const { w, fig, view } = ctx
  const centre = X(1518),
    bridge = Z(225)
  // Two lanes of fleeing silhouettes on the wearing course, above the arch.
  for (let i = 0; i < 16; i++) {
    const guard = i % 5 === 1
    const x = centre - 4.86 + 1.39 * (i >> 1) + (i % 2) * 0.31
    const z = bridge + (i % 2 ? 0.38 : -0.37)
    const man = fig({
      name: 'Мост · ' + (i + 1),
      xyz: [x, 1.565, z],
      size: 1.19 + 0.22 * Math.sin(i * 4) ** 2,
      pose: guard ? 'guard' : i % 3 ? 'run' : 'walk',
      ...(guard && grip(i)),
      hat: guard ? 'helmet' : undefined,
      yaw: guard ? 81 : -87 + 13 * Math.cos(i),
      skin: i % 4 ? 0xc78052 : 0x815036,
      cloth: guard ? 0x302a28 : undefined,
      skirt: guard ? 0x67432f : undefined,
      look: [i % 2 ? 14 : -9, i % 3 ? 6 : -26],
      block: false,
    })
    if (guard) pike(man)
  }
  // The flooded road, the bank and the armed column waiting on the right.
  for (const [i, u] of [1406, 1431, 1451, 1489, 1501, 1547, 1578, 1617, 1639, 1665, 1693].entries()) {
    const reach = i % 3 === 0
    fig({
      name: 'В воде · ' + (i + 1),
      xyz: [X(u), reach ? -0.31 : -0.04, Z(235 + 9 * Math.sin(i * 4.1))],
      size: 1.46,
      pelvis: true,
      pose: reach ? 'plead' : 'swim',
      yaw: 72 * Math.cos(i * 2),
      look: [19, -23],
      skin: i % 2 ? 0xc38561 : 0x8b573e,
      block: false,
    })
  }
  for (let i = 0; i < 21; i++) {
    const armed = i % 3 !== 0
    const u = 1610 + (i % 11) * 14.1 + (i >= 11 ? 6 : 0),
      v = 293 + Math.sin(i * 0.68) * 6 + (i >= 11 ? 12 : 0)
    const man = fig({
      name: 'Под копьями · ' + (i + 1),
      at: [u, v],
      pose: armed ? (i % 2 ? 'guard' : 'walk') : ['lunge', 'kneel', 'run'][(i % 7) % 3],
      size: 1.58 + 0.24 * Math.cos(i * 2),
      yaw: armed ? -68 + 29 * Math.cos(i) : -82,
      ...(armed && grip(i)),
      hat: armed ? 'helmet' : undefined,
      look: [24 * Math.sin(i), -17 * Math.cos(i)],
      cloth: armed ? [0x3f3231, 0x64402f, 0x343538][i % 3] : undefined,
      skirt: armed ? 0x56312b : undefined,
      skin: 0xb68165,
    })
    if (armed) pike(man)
  }
  for (const [i, [u, v]] of [
    [1412, 307],
    [1425, 315],
    [1422, 296],
    [1437, 306],
    [1454, 304],
    [1464, 294],
    [1444, 326],
    [1401, 333],
    [1431, 344],
    [1417, 355],
  ].entries())
    fig({
      name: 'На склоне пожара · ' + (i + 1),
      at: [u, v],
      size: 1.53 + 0.39 * Math.sin(i) ** 2,
      pose: ['despair', 'bent', 'run', 'guard', 'reach'][i % 5],
      yaw: 52 * Math.cos(i),
      skin: 0xc38761,
      cloth: i % 3 ? undefined : 0x472521,
    })
  const machine = earMachine(w)
  for (const [i, [u, v, pose, yaw]] of [
    [1458, 386, 'prone', -74],
    [1478, 390, 'crawl', 66],
    [1491, 386, 'ground', 38],
    [1451, 370, 'bent', 79],
    [1478, 354, 'reach', 180],
  ].entries())
    fig({ name: 'У края лезвия · ' + (i + 1), at: [u, v], pose, size: 1.88, yaw, skin: 0xc79771 })
  const [x, y, z] = machine.position.toArray()
  view('blade', 'Уши и клинок', [x + 4.2, y + 5.5, z + 7.6], [x + 0.8, y + 2.8, z])
  view('fire', 'Горящий город', [51, 6.8, -29.5], [49.6, 4, -47])
  view('bridge', 'На мосту', [centre + 0.8, 2.37, bridge + 5.6], [centre - 0.52, 2.57, bridge])
  view('army', 'Под копьями', [61.5, 3.25, -27.6], [62.4, 2.04, -35.77])
  ossuary(ctx)
}
