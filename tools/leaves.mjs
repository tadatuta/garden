import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { instruments } from '../src/world/hell.js'
import { leafChoir } from '../src/world/leafChoir.js'
import { perform } from '../src/world/rig.js'
import { locate, voices } from '../src/acoustics.js'
import { skinnedPoints, skinGap } from './grip.mjs'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { ground, cpu, height, cast: [], paints: [], animate: [], scene: new T.Scene(), block() {} }
  instruments(w)
  const before = w.cast.length
  leafChoir(w)
  const group = w.cast.slice(before)
  assert(group.every((a) => a.additional))
  const sources = voices(w)
  const pos = new T.Vector3(),
    u = new T.Vector3()
  const parent = w.resonators.folio.parent
  const byName = (name) => parent.getObjectByName(name)
  const grip = ['Когти на правом плече певчего', 'Когти на левом плече певчего'].map(byName)
  const book = w.resonators.leaves.parent
  const heads = ['Макушка под книгой', 'Опора переплёта'].map(byName)
  const finger = byName('Кончик указательного пальца')
  const singer = w.resonators.readerBreath.parent
  const sound = [
    ['sableSnarl', 1.83],
    ['leaves', 1.98],
    ['readerBreath', 2.6],
    ['profileCry', 3.36],
    ['tiltBreath', 4.12],
    ['grinBreath', 4.51],
    ['foldsCry', 6.56],
  ].map(([key, at]) => {
    const anchor = w.resonators[key]
    assert(anchor, key)
    const matches = sources.filter((s) => s.object === anchor)
    assert.equal(matches.length, 1, key)
    assert(matches[0].event)
    assert.deepEqual(matches[0].cue, [7.2, at])
    return matches[0]
  })
  const mm = (x) => Number((x * 1000).toFixed(2))
  const claws = [],
    feet = [],
    edge = []
  function frame(t) {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, parent.position)
    w.scene.updateMatrixWorld()
    for (const s of sound) assert(locate(s, pos).distanceTo(s.object.getWorldPosition(u)) < 1e-7)
    for (const head of heads) {
      const p = book.worldToLocal(head.getWorldPosition(pos))
      assert(Math.abs(p.x) < 0.41 && Math.abs(p.z) < 0.47 && Math.abs(p.y + 0.002) < 1e-6)
    }
    const point = parent.worldToLocal(finger.getWorldPosition(pos))
    assert(point.y > 1.047 && point.x < 1.5 && point.x > 1.23)
    return [
      ...sound.map((s) => locate(s, new T.Vector3()).toArray()).flat(),
      ...book.matrix.elements,
      ...finger.matrix.elements,
    ]
  }
  const first = frame(0)
  assert.equal(group.length, 4)
  const tracks = ['Правая задняя лапа', 'Левая задняя лапа', 'Лапы в щели между инструментами'].map(
    byName
  )
  const hind = tracks.map((o) => {
    const p = o.geometry.attributes.position
    let gap = Infinity
    for (let j = 0; j < p.count; j++) {
      pos.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, pos.y - terrainY(ground, pos.x, pos.z))
    }
    return gap
  })
  const foreedge = []
  const brow = byName('Тёмная морда с белыми усами')
  const headToBook = new T.Matrix4()
  const arm = parent.worldToLocal(finger.getWorldPosition(new T.Vector3()))
  frame(2.3)
  assert(parent.worldToLocal(finger.getWorldPosition(pos)).x < arm.x - 0.035)
  frame(4.51)
  assert(w.resonators.grinBreath.parent.rotation.x > 0.26)
  frame(6.56)
  assert(w.resonators.foldsCry.vibration > 0.8)
  for (let j = 0; j <= 72; j++) {
    const here = frame(j * 0.1)
    assert.deepEqual(frame(j * 0.1), here)
    if (j % 6 !== 0 && j !== 26 && j !== 34) continue
    headToBook.copy(book.matrixWorld).invert().multiply(brow.matrixWorld)
    const skin = brow.geometry.attributes.position
    let closest = Infinity
    for (let k = 0; k < skin.count; k++) {
      pos.fromBufferAttribute(skin, k).applyMatrix4(headToBook)
      if (Math.abs(pos.x) < 0.43 && Math.abs(pos.z) < 0.49) closest = Math.min(closest, -pos.y)
    }
    foreedge.push(closest)
    for (const a of group) {
      const o = a.o,
        points = skinnedPoints(o)
      if (o === singer) for (const paw of grip) claws.push(skinGap(o, points, paw))
      const attrs = o.geometry.attributes.joints
      const soles = [Infinity, Infinity]
      let hair = Infinity
      for (let i = 0; i < points.length; i++) {
        const joint = attrs.getX(i)
        if (joint === 3 && o === heads[0].parent) {
          const v = book.worldToLocal(pos.copy(points[i]).applyMatrix4(parent.matrixWorld))
          if (Math.abs(v.x) < 0.43 && Math.abs(v.z) < 0.49) hair = Math.min(hair, -v.y)
        }
        if (joint < 19) continue
        const k = a.body.legs.findIndex((l) => joint === l.thigh + 2)
        if (k < 0) continue
        pos.copy(points[i]).applyMatrix4(parent.matrixWorld)
        soles[k] = Math.min(soles[k], pos.y - terrainY(ground, pos.x, pos.z))
      }
      if (hair !== Infinity) edge.push(hair)
      feet.push(...soles)
    }
  }
  console.log(
    'rear paws',
    hind.map(mm),
    'binding above brow',
    mm(Math.min(...foreedge)),
    mm(Math.max(...foreedge))
  )
  assert(
    hind.every((d) => d >= 0 && d < 0.004),
    'animal foot clearance'
  )
  assert(
    foreedge.every((d) => d >= 0 && d < 0.005),
    'binding over the brow'
  )
  const last = frame(7.2)
  assert(first.every((v, i) => Math.abs(v - last[i]) < 0.000001))
  const range = (a) => [mm(Math.min(...a)), mm(Math.max(...a))]
  console.log(
    cpu ? 'lite' : 'full',
    'mm',
    'claws',
    range(claws),
    'feet',
    range(feet),
    'cover',
    range(edge)
  )
  assert(
    claws.every((d) => d > 0 && d < 0.01),
    'claws must follow the surface of each shoulder'
  )
  assert(
    feet.every((d) => d >= 0 && d < 0.007),
    'sole gap'
  )
  assert(
    edge.every((d) => d >= 0 && d < 0.004),
    'hair at binding'
  )
}
