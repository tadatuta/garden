import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height, X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { listeners } from '../src/world/choir/index.js'
import { instruments } from '../src/world/hell.js'
import { perform } from '../src/world/rig.js'
import { arrange } from '../src/world/arrangement.js'

import { locate, voices } from '../src/acoustics.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    r: randomSeed(2143019306),
    blocks: [],
    block(...b) {
      this.blocks.push(b)
    },
    height,
    paints: [],
    cast: Array(115),
    animate: [],
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const p = w.ground.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))

  instruments(w)
  listeners(w)
  w.cast = w.cast.slice(-28)
  arrange(w)
  w.scene.updateMatrixWorld()
  const sound = voices(w).filter((s) => s.actor)
  const eye = new T.Vector3(X(1514), 2, Z(755))
  const v = new T.Vector3(),
    u = v.clone()
  const drum = w.resonators.reed.parent.matrixWorld.clone().invert()
  // Separate the bass's hands from the actual sleeve in the local frame
  // of the cantor. Bound the entire cloth, including pleats between rings.
  const cantor = w.accents.herald.emitter.object.parent.parent
  const bass = w.cast.find((a) => a.u === 1485 && a.v === 777)
  const toCloth = cantor.matrixWorld.clone().invert().multiply(bass.o.matrixWorld)
  const cloth = cantor.geometry.attributes.position
  const sleeve = []
  const corner = (i) => new T.Vector3().fromBufferAttribute(cloth, cantor.geometry.index?.getX(i) ?? i)
  for (let i = 0; i < (cantor.geometry.index?.count ?? cloth.count); i += 3) {
    const tri = new T.Triangle(corner(i), corner(i + 1), corner(i + 2))
    const box = new T.Box3().setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(0.025)
    if (box.min.x < -0.45) sleeve.push({ tri, box })
  }
  const hand = new T.Vector3()
  const nearest = new T.Vector3()
  const look = new Map(),
    close = new Map()
  for (const a of w.cast) {
    const role = a.character
    const voice = sound.find((s) => s.actor === a)
    assert.equal(voice.gain, role.gain)
    assert.equal(a.choir.beats.length, 9)
    for (const [t] of a.choir.beats) {
      assert(a.study(t + 0.27).fix > 0.06)
      const [key, delay] = role.answer
      const { marks, cycle, offset } = w.accents[key]
      assert(
        marks.some((mark) => Math.abs(Math.sin((Math.PI * (t - delay + offset - mark)) / cycle)) < 1e-9)
      )
    }
  }
  assert.equal(sound.length, 28)
  assert.equal(new Set(sound.map((s) => s.cue[1])).size, 28)
  const lips = new Map()
  const chest = new T.Matrix4()
  const probes = w.cast.map((a) => {
    const { position, joints } = a.o.geometry.attributes
    const members = [[], [], [], [], [], [], [], []]
    for (let j = 0; j < position.count; j++) {
      const x = joints.getX(j),
        y = joints.getY(j)
      const hand = a.pose === 'kneel' && (x === 15 || x === 18)
      if (!hand && position.getY(j) > 0.165) continue
      const idx = hand
        ? x === 15
          ? 6
          : 7
        : x === 21
          ? 0
          : x === 24
            ? 1
            : x === 1 || x === 2
              ? 2
              : x === 19 || x === 20
                ? 3
                : x === 22 || x === 23
                  ? 4
                  : x === 18 || x === 26
                    ? 5
                    : -1
      if (idx >= 0)
        members[idx].push([
          new T.Vector3().fromBufferAttribute(position, j),
          a.b[x],
          a.b[y],
          joints.getZ(j) / 255,
        ])
    }
    return { a, members, lo: members.map(() => 999), hi: members.map(() => -999) }
  })
  for (let f = 0; f <= 170; f++) {
    const t = f * 0.198
    for (const update of w.animate) update(t)
    perform(w, t, eye)
    for (const source of sound) {
      const a = source.actor
      const face = a.body.face
      const mouth = v
        .set(0, -0.49, 0.73)
        .multiplyScalar(face.h)
        .applyMatrix4(face.frame)
        .applyMatrix4(a.b[face.slot])
        .applyMatrix4(a.o.matrixWorld)
      assert(mouth.distanceTo(locate(source, u)) < 0.0001)
      assert(source.gain > 0.06 && source.gain < 0.15)
      lips.set(a, Math.max(lips.get(a) ?? 0, a.character.lip))
      look.set(a, Math.max(look.get(a) ?? 0, a.fixation))
      if (Math.hypot(a.o.position.x - X(1594), a.o.position.z - Z(759)) < 4 && f % 3 === 0) {
        const { position: p, joints: j } = a.o.geometry.attributes
        for (let k = 0; k < p.count; k += 3) {
          v.fromBufferAttribute(p, k)
            .applyMatrix4(a.b[j.getX(k)])
            .lerp(u.fromBufferAttribute(p, k).applyMatrix4(a.b[j.getY(k)]), j.getZ(k) / 255)
            .applyMatrix4(a.o.matrixWorld)
            .applyMatrix4(drum)
          const distance = Math.max(Math.hypot(v.x, v.y - 1) - 1.064, Math.abs(v.z + 0.315) - 1.39)
          close.set(a, Math.min(distance, close.get(a) ?? 1))
        }
      }
    }
    for (const { a, members, lo, hi } of probes) {
      if (a.pose === 'kneel') chest.copy(a.b[2]).invert()
      let gap = 0
      members.forEach((points, i) => {
        let min = 999
        for (const [p, b, c, m] of points) {
          v.copy(p).applyMatrix4(b).lerp(u.copy(p).applyMatrix4(c), m)
          if (i >= 6) {
            // A separating plane through the facing edges of the two hands,
            // in the rotating chest frame, includes the tips of curled fingers.
            if (a === bass) {
              hand.copy(v).applyMatrix4(toCloth)
              assert(hand.x < -0.45, 'hand crosses into the cantor')
              for (const { tri, box } of sleeve) {
                if (!box.containsPoint(hand)) continue
                const gap = tri.closestPointToPoint(hand, nearest).distanceTo(hand)
                assert(gap > 0.025, [a.o.name, t, 'sleeve', gap].join(' '))
              }
            }
            min = Math.min(min, v.applyMatrix4(chest).x * (i === 6 ? -1 : 1))
            continue
          }
          v.applyMatrix4(a.o.matrixWorld)
          min = Math.min(min, v.y - terrainY(w.ground, v.x, v.z))
        }
        if (i >= 6 && a.pose === 'kneel') {
          assert(points.length > 0)
          gap += min
        }
        lo[i] = Math.min(lo[i], min)
        hi[i] = Math.max(hi[i], min)
      })
      if (a.pose === 'kneel') assert(gap > 0.004, [a.o.name, t, 'palms', gap].join(' '))
    }
  }
  let worst = 0
  for (const { a, lo, hi } of probes) {
    assert(look.get(a) > 0.04, a.o.name)
    if (close.has(a)) assert(close.get(a) > 0.016, [a.o.name, 'drum', close.get(a)].join(' '))
    assert(lips.get(a) > 0.01, a.o.name)
    for (const id of a.pose === 'sit' ? [0, 1, 2, 5] : a.pose === 'kneel' ? [0, 1, 3, 4] : [0, 1]) {
      assert(lo[id] > -0.003 && hi[id] < 0.009, [a.o.name, id, lo[id], hi[id]].join(' '))
      worst = Math.max(worst, hi[id])
    }
  }
  console.log(cpu ? 'lite' : 'full', '28 singers, maximum support gap in mm', (worst * 1000).toFixed(2))
}
