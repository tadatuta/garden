import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { circleOfPipes } from '../src/world/pipers/index.js'
import { perform } from '../src/world/rig.js'
import { voices, locate } from '../src/acoustics.js'
const v = () => new T.Vector3()
const a = v(),
  b = v(),
  p = v(),
  q = v()
const camera = new T.Vector3(53, 13, -6)
for (const cpu of [true, false]) {
  detail(cpu)
  const taps = [],
    bells = []
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    cast: Array(93),
    animate: [],
    block() {},
    cue(name, source) {
      assert.equal(name, 'handbell')
      bells.push(v().setFromMatrixPosition(source.matrixWorld))
    },
    pitSound(x, z, name, y) {
      taps.push({ name, position: new T.Vector3(x, y, z) })
    },
  }
  circleOfPipes(w)
  w.cast = w.cast.slice(93)
  const sources = voices(w).filter((s) => s.actor)
  const dancers = w.cast.filter((s) => s.dance)
  assert.equal(dancers.length, 5)
  const cues = dancers.map((s) => s.character.cue[1])
  let bellCount = 0,
    stretch = 0,
    slide = 0,
    worst = 0
  const volumes = new Set(),
    contacts = []
  function pose(t) {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, camera)
  }
  for (let j = 0; j <= 1500; j++) {
    const t = j / 60
    taps.length = 0
    pose(t)
    if (bells.length) {
      const guide = w.cast[8]
      const { slot, point } = guide.masque.grip
      const lip = q.fromArray(point).applyMatrix4(guide.b[slot]).applyMatrix4(guide.o.matrixWorld)
      assert(bells.at(-1).distanceTo(lip) < 1e-6)
      bellCount += bells.length
      bells.length = 0
    }
    for (const tap of taps) {
      volumes.add(tap.name)
      let min = Infinity
      for (const actor of w.cast) {
        const { dance, o, beat } = actor
        const foot = Math.floor(beat) % 2
        const bone = actor.b[(dance ? 21 : 19) + foot * 3]
        if (dance) p.fromArray(actor.body.legs[foot].ankle)
        else p.set(foot ? 0.139 : -0.139, 0.09, 0)
        p.applyMatrix4(bone).applyMatrix4(o.matrixWorld)
        min = Math.min(min, Math.hypot(p.x - tap.position.x, p.z - tap.position.z))
      }
      slide = Math.max(slide, min)
    }
    for (const s of sources) {
      const actor = s.actor
      const face = actor.body?.face
      if (face)
        q.set(0, -0.49, 0.73)
          .multiplyScalar(face.h)
          .applyMatrix4(face.frame)
          .applyMatrix4(actor.b[face.slot])
      else q.fromArray(actor.masque.origin).applyMatrix4(actor.b[actor.masque.joint])
      assert(locate(s, p).distanceTo(q.applyMatrix4(actor.o.matrixWorld)) < 0.0001)
    }
    for (const [i, dancer] of dancers.entries()) {
      const { dance, b: mat } = dancer
      const { id, elbow, wrist, shoulder, finger } = dance.arm
      const length =
        a.fromArray(shoulder).distanceTo(b.fromArray(elbow)) + b.distanceTo(p.fromArray(wrist))
      const now =
        a.applyMatrix4(mat[2]).distanceTo(b.applyMatrix4(mat[id])) +
        b.distanceTo(p.applyMatrix4(mat[id + 1]))
      stretch = Math.max(stretch, Math.abs(now - length))
      if (Math.abs(t - cues[i]) < 1.3 && dancer.fixation > 0.3) dance.seen = true
      if (i === 0) {
        const tip = a.copy(dance.tip).applyMatrix4(mat[finger]).applyMatrix4(dancer.o.matrixWorld)
        const gap = tip.distanceTo(dance.hand)
        worst = Math.max(worst, gap)
        contacts.push(gap)
      }
    }
  }
  contacts.sort((a, b) => a - b)
  console.log(cpu ? 'lite' : 'full', {
    slide,
    stretch,
    worst,
    median: contacts[750],
    q90: contacts[1350],
    volumes: [...volumes],
    seen: dancers.map((d) => d.dance.seen),
  })
  assert.equal(sources.length, 10)
  assert(stretch < 0.001)
  assert(worst < 0.001)
  assert.equal(bellCount, 1)
  assert.equal(volumes.size, 6)
  assert(slide < 0.00001)
  for (const dancer of dancers) assert(dancer.dance.seen, dancer.o.name)
  taps.length = 0
  pose(25)
  pose(25)
  pose(1)
  pose(19)
  assert.equal(bells.length, 0)
  assert.equal(taps.length, 0)
}
