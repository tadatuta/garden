import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { dragonTree } from '../src/world/dragonTree.js'
import { meetingScale } from '../src/world/map.js'
import { surface, crossing, partition, assertClear, failPose } from './lib/contacts.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  let draws = 0
  const w = {
    scene: new T.Scene(),
    paints: [],
    cpu,
    animate: [],
    block() {},
    r() {
      draws++
    },
  }
  dragonTree(w)
  assert.equal(draws, 600)
  const tree = w.scene.getObjectByName('Драконово дерево')
  tree.updateMatrixWorld()
  const { position, wind } = tree.geometry.attributes
  // Reproject the model into the same atlas frame as Adam. Only the
  // leaf tips move. Every tuft must still have a fixed socket.
  let highest = Infinity
  const roots = [
    [40, 596],
    [63, 590],
    [19, 598],
    [30, 638],
    [49, 579],
    [74, 577],
    [98, 609],
    [121, 632],
  ]
  const found = new Set()
  for (let i = 0; i < position.count; i++) {
    const u = 71 + (position.getX(i) * tree.scale.x) / meetingScale
    const v = 810 - (position.getY(i) * tree.scale.y) / meetingScale
    highest = Math.min(v, highest)
    if (v > 646 || wind.getX(i) <= 0 || wind.getX(i) > 0.002) continue
    for (const q of roots) if (Math.hypot(u - q[0], v - q[1]) < 9) found.add(q)
  }
  assert(highest > 516 && highest < 530, 'crown at ' + highest)
  assert.equal(found.size, roots.length)
  const runners = tree.children.filter((o) => o.name === 'Усик лозы')
  assert.equal(runners.length, 3)
  // Check triangles, since the long grasped section has vertices only at its ends.
  const branches = surface(tree, null, (p) => p.y > 2.7 && p.y < 8.6 && p.x < -0.7)
  branches.skin()
  const hitTree = partition(branches)
  const faces = []
  const marks = [
    [39, 716],
    [24, 691],
    [30, 654],
  ]
  for (const [i, runner] of runners.entries()) {
    const body = tree.getObjectByName('Птица на лозе ' + (i + 1))
    const legs = tree.getObjectByName('Лапки · ' + body.name)
    const [u, v] = marks[i]
    const centre = body.getWorldPosition(new T.Vector3()).sub(tree.position)
    assert(Math.hypot(71 + centre.x / meetingScale - u, 810 - centre.y / meetingScale - v) < 6, body.name)
    const twig = surface(runner)
    twig.skin()
    for (const side of [-1, 1]) {
      const foot = surface(legs, null, (p) => side * p.z > 0.015 && p.y < 0.05)
      foot.skin()
      if (!crossing(foot, twig))
        failPose('Missing grip', 0, [legs.name, runner.name], legs.getWorldPosition(new T.Vector3()))
    }
    const plumage = surface(body)
    plumage.skin()
    assertClear(crossing(plumage, twig), 0)
    assertClear(crossing(plumage, branches), 0)
    const head = surface(body.getObjectByName('Голова · ' + body.name))
    const jaw = surface(body.getObjectByName('Клюв · ' + body.name))
    const hitTwig = partition(twig)
    for (const part of [head, jaw]) {
      partition(part)
      faces.push({ part, hitTwig })
    }
  }
  for (let k = 0; k <= 360; k++) {
    const t = k / 20
    for (const advance of w.animate) advance(t)
    tree.updateMatrixWorld()
    for (const { part, hitTwig } of faces) {
      part.skin()
      assertClear(hitTree(part), t)
      assertClear(hitTwig(part), t)
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    'crown',
    highest.toFixed(1),
    '8 rosettes, 6 grips, 361 head poses per bird'
  )
}
