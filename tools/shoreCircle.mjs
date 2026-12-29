import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { voices, locate, bearing } from '../src/acoustics.js'
import { cueCycle, cueSpeed, crossedCue } from '../src/world/events.js'
import { cuts } from '../src/foley.js'
import { shoreCircle } from '../src/world/shoreCircle.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { ground, cpu, scene: new Group(), animate: [], paints: [], cast: [], block() {} }
  const { fruit, people } = shoreCircle(w)
  assert.equal(people.length, 20)
  const parts = []
  for (const [i, root] of [fruit, ...people].entries()) {
    root.traverse((o) => {
      if (!o.isMesh) return
      const s = surface(o)
      const hit = partition(s)
      const arm = o.name.endsWith('рука')
      parts.push({ s, hit, i, o, arm, body: arm || /колени|лицо/.test(o.name) })
    })
  }
  const sounds = voices(w).filter((s) => s.detailKey)
  assert.equal(sounds.length, 6)
  const camera = new PerspectiveCamera()
  camera.position.copy(fruit.position).add(new Vector3(0, 0.4, 3.3))
  const pose = (t) => {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
  }
  const times = [...Array.from({ length: 33 }, (_, i) => (23 * i) / 32), 22.99, 23.01]
  for (const s of sounds) {
    const [period, at] = s.cue
    assert.equal(crossedCue(at - 0.01, at, period, at), 0)
    assert.equal(crossedCue(at, at, period, at), null)
    assert.equal(crossedCue(at, at + period, period, at), null)
    times.push(at - 0.22, at + 0.13)
    if (s.name === 'brush') continue
    const rate = cueSpeed(s.cueSeed, cueCycle(at, ...s.cue)) * s.pitch
    const env = cuts[s.name][2]
    const peak = at + env.indexOf(Math.max(...env)) / (20 * rate)
    pose(peak)
    const sound = locate(s, new Vector3())
    assert(s.object.scale.y > 1, s.detailKey + ' missed peak')
    assert(bearing(camera, sound, s.range).gain > 0.03, s.detailKey)
    assert.equal(bearing(camera, sound.clone().add(new Vector3(0, 10, 0)), s.range).gain, 0)
    assert(sound.distanceTo(s.object.parent.getWorldPosition(new Vector3())) < 0.13)
    times.push(peak)
  }
  for (const t of times) {
    pose(t)
    for (const [j, a] of parts.entries()) {
      a.s.skin()
      if (!t && a.i && a.o.parent.isGroup) {
        let gap = Infinity
        for (const p of a.s.points) {
          const d = p.y - terrainY(ground, p.x, p.z)
          if (d < -0.0021) failPose('Below the bank', t, [a.o.name], p)
          gap = Math.min(gap, d)
        }
        if (a.arm || a.o.name.endsWith('колени')) assert(gap < 0.006, a.o.name + ' floating ' + gap)
      }
      for (let k = 0; k < j; k++) {
        const b = parts[k]
        // Skip joined surfaces within one figure, but check each arm
        // against both knees, the other hand and the face.
        if (a.i === b.i && !(a.arm && b.body)) continue
        if (a.s.box.intersectsBox(b.s.box)) assertClear(a.hit(b.s), t)
      }
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    times.length,
    'poses, 20 seated figures, berry, five voices and stem'
  )
}
