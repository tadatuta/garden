import assert from 'node:assert/strict'
import { Group, Matrix4, Vector3 } from 'three'
import { voices, locate } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { cueSpeed } from '../src/world/events.js'
import { detail } from '../src/forms.js'
import { distantFord } from '../src/world/distantFord.js'
import { beginScene } from '../src/world/identity.js'
import { Z, closeUps } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { assertClear, crossing, failPose, partition, surface } from './lib/contacts.mjs'

const ground = terrain()
const bank = Z(225) + 0.99
for (const cpu of [true, false]) {
  detail(cpu)
  const sounds = [],
    obstacles = []
  const w = {
    cpu,
    scene: new Group(),
    paints: [],
    animate: [],
    cast: [],
    block: (...p) => obstacles.push(p),
    pitSound: (...hit) => sounds.push(hit),
  }
  beginScene(w, 'scenes/fire')
  const { group, contacts, rings } = distantFord(w)
  const tracks = voices(w).filter((s) => s.actor)
  assert.equal(tracks.length, 10)
  assert.equal(new Set(tracks.map((s) => s.actor.key)).size, 10)
  const [period] = tracks[0].cue
  assert.equal(period, 21.8)
  w.scene.updateMatrixWorld()
  const meshes = group.map(({ actor }) => {
    assert(actor.key.startsWith('scenes/fire/moat-'))
    assert(actor.o.scale.x >= 0.64 && actor.o.scale.x < 0.7)
    const mesh = surface(actor.o, actor.b)
    // Keep hinges in the same region as their distal segments and
    // exclude the shoulder and hip seams, where surfaces intentionally
    // meet the trunk. A wrist must never pass through the face.
    const parts = [
      [1, 7, 8],
      [2, 10],
      [3, 11],
      [4, 12],
      [5, 13],
    ].map((bones) => {
      const part = { tris: mesh.tris.filter((t) => bones.includes(t.bone)), skin() {} }
      return { part, hit: partition(part, true) }
    })
    return { ...mesh, actor, parts }
  })
  const time = (t) => {
    for (const animate of w.animate) animate(t)
    for (const a of w.cast) a.update(a, t)
  }
  for (const view of Object.values(closeUps.fire))
    for (const [x, z, r] of obstacles)
      if (Math.hypot(view.x - x, view.z - z) < r + 0.34)
        failPose('Entry meets the moat', 0, [view.name], new Vector3(x, 0, z))
  const phases = new Set([0, period])
  for (let j = 1; j < 52; j++) phases.add((j * period) / 52)
  for (const { cue } of tracks) {
    phases.add(cue[1])
    phases.add(cue[1] + 0.5)
  }
  // Every vertex remains above the actual two triangles of its riverbed
  // cell, including the crown and fingertips in the inverted figure.
  for (const t of phases) {
    time(t)
    for (const [i, mesh] of meshes.entries()) {
      const { actor: a } = mesh
      mesh.skin()
      for (const [k, { part }] of mesh.parts.entries()) {
        part.skin()
        for (let j = 0; j < k; j++) assertClear(mesh.parts[j].hit(part), t)
      }
      for (const p of mesh.points) {
        if (!(p.y > terrainY(ground, p.x, p.z))) failPose('Below riverbed', t, [a.key], p)
        if (p.z < bank) failPose('Through the bridge', t, [a.key], p)
      }
      for (let j = 0; j < i; j++) assertClear(crossing(meshes[j], mesh), t)
      if (!t && a.key.endsWith('-heels')) {
        assert(mesh.box.max.y > 0.52)
        const joints = a.o.geometry.attributes.joints
        for (const id of [4, 5]) assert(mesh.points.some((p, i) => joints.getX(i) === id && p.y > 0.48))
      }
    }
  }
  // A voice belongs to a mouth clear of water throughout the clip.
  // Two swimmers have only the sound of a leg and arm dragging in the water.
  assert.equal(tracks.filter((s) => s.name === 'brush').length, 2)
  const point = new Vector3(),
    matrix = new Matrix4()
  for (const s of tracks) {
    const [period, at] = s.cue
    for (const cycle of [0, 1]) {
      const duration = cuts[s.name][1] / (s.actor.masque.rate * cueSpeed(s.actor.id, cycle))
      for (let i = 0; i <= 32; i++) {
        const t = at + period * cycle + (duration * i) / 32
        time(t)
        locate(s, point)
        if (s.name === 'brush') {
          if (Math.abs(point.y) > 0.12) failPose('Distant stroke', t, [s.actor.key], point)
        } else if (!(point.y > 0)) failPose('Submerged breath', t, [s.actor.key], point)
      }
    }
  }
  // Recover the actual descending finger, the spreading ripple and its
  // spatial sound at the same time, including the first repeat.
  const voiced = contacts.filter((c) => c.sound)
  assert.equal(voiced.length, 6)
  assert.equal(new Set(voiced.map((c) => c.actor)).size, 6)
  for (const { actor, id, tip, cue, point: centre } of contacts) {
    const t = cue[1]
    time(t)
    point.fromArray(tip).applyMatrix4(actor.b[id]).applyMatrix4(actor.o.matrixWorld)
    if (Math.abs(point.y) > 0.00001 || point.setY(centre.y).distanceTo(centre) > 0.00001)
      failPose('Missed fingertip', t, [actor.key], point)
    let found = false
    for (let i = 0; i < rings.count; i++) {
      rings.getMatrixAt(i, matrix)
      if (point.setFromMatrixPosition(matrix).distanceTo(centre) < 0.00001) found = true
    }
    assert(found, 'Missing entry ring')
  }
  time(0)
  sounds.length = 0
  for (let i = 1; i <= 1090; i++) {
    const t = (i * 2 * period) / 1090
    time(t)
    const count = sounds.length
    time(t)
    assert.equal(sounds.length, count)
  }
  assert.equal(sounds.length, 2 * voiced.length)
  for (const { point: p, sound } of voiced)
    assert.equal(
      sounds.filter(([x, z, k, y]) => x === p.x && z === p.z && k === sound && y === 0).length,
      2
    )
  time(0)
  time(period)
  assert.equal(sounds.length, 2 * voiced.length)
  console.log(
    cpu ? 'lite' : 'full',
    phases.size,
    'moat poses,',
    tracks.length,
    'sources,',
    contacts.length,
    'water entries,',
    sounds.length,
    'splashes in two cycles'
  )
}
