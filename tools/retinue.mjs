import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height, X, Z, base } from '../src/world/map.js'
import { throneScale } from '../src/world/stature.js'
import { terrainY } from '../src/world/grove.js'
import { retinue } from '../src/world/retinue/index.js'
import { perform } from '../src/world/rig.js'
import { arrange } from '../src/world/arrangement.js'
import { stageAt, plunges, waterY } from '../src/world/cycle.js'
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
    cast: Array(157),
    ground: makeTerrain(),
  }
  retinue(w)
  w.cast = w.cast.slice(157)
  arrange(w)
  w.scene.updateMatrixWorld()
  const sound = voices(w).filter((s) => s.actor)
  assert.equal(w.cast.length, 12)
  // The canopy and the witnesses have different scales. Guard their
  // physical spacing in the assembled scene, independent of camera framing.
  const places = w.cast.map((a) => {
    const { x, z } = a.o.position
    const radius = Math.hypot(x - X(1718), z - Z(835))
    assert(radius > 2.3 && radius < 4.9, a.key + ' outside court')
    assert.deepEqual(w.blocks[a.collider].slice(0, 2), [x, z], a.key + ' stale obstacle')
    return new T.Vector2(x, z)
  })
  assert.equal(places.filter((p) => p.x < X(1718)).length, 6)
  for (const [i, p] of places.entries())
    for (const q of places.slice(i + 1)) assert(p.distanceTo(q) > 0.85, 'crowded witnesses')
  assert.equal(sound.length, 12)
  assert.equal(new Set(sound.map((s) => s.cue[1])).size, 12)
  for (const s of sound) assert(s.bone === s.actor.b[s.actor.body.face.slot])
  const eye = new T.Vector3(X(1718), 12, Z(835))
  const v = new T.Vector3(),
    u = new T.Vector3()
  assert.equal(new Set(w.cast.map((a) => a.character.response.join())).size, 12)
  const floor = base(1718, 835)
  const surface = T.MathUtils.lerp(floor, waterY, throneScale)
  for (const a of w.cast) {
    for (const impact of [plunges[0], plunges[4]]) {
      assert(a.study(impact.t - 0.39).fix > 0.7)
      assert(a.focusTarget.y > surface)
      assert.equal(a.study(impact.t).startle, 0)
      const expected = new T.Vector3(
        X(1718) + throneScale * impact.x,
        surface,
        Z(835) + throneScale * impact.z
      )
      assert(a.focusTarget.distanceTo(expected) < 0.00001, a.key + ' gaze missed splash')
      assert(a.study(impact.t + 0.29).blink > 0)
      assert(a.study(impact.t + 0.29).startle > 0)
      assert.equal(a.study(impact.t + 2.8).startle, 0)
    }
  }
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
  for (let f = 0; f <= 320; f++) {
    const t = f * 0.1
    w.judgement = { pose: stageAt(t) }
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
      assert(source.gain > 0.07 && source.gain < 0.15)
      lips.set(a, Math.max(lips.get(a) ?? 0, a.character.lip))
      if (f === 194) assert(a.fixation > 0.5, a.o.name)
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
      if (a.pose === 'kneel') assert(gap > 0.004, [a.o.name, t, gap].join(' '))
    }
  }
  let worst = 0
  for (const { a, lo, hi } of probes) {
    assert(lips.get(a) > 0.01, a.o.name)
    for (const id of a.pose === 'sit' ? [0, 1, 2, 5] : a.pose === 'kneel' ? [0, 1, 3, 4] : [0, 1]) {
      assert(lo[id] > -0.003 && hi[id] < 0.009, [a.o.name, id, lo[id], hi[id]].join(' '))
      worst = Math.max(worst, hi[id])
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    '12 court witnesses, maximum support gap in mm',
    (worst * 1000).toFixed(2)
  )
}
