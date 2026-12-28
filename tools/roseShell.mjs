// Three figures behind the pierced pink rind and the stem through the top.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { roseShell, roseTube, roseThorn } from '../src/world/roseShell.js'
import { shellFriend } from '../src/world/shellFriend.js'
import { shellFlower } from '../src/world/shellFlower.js'
import { lawnStrawHat } from '../src/world/lawnStrawHat.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition, gap } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    cast: [],
    paints: [],
    after: [],
    animate: [],
    r: randomSeed(7934),
    blocks: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  const rose = roseShell(w)
  const { tube, glass } = roseTube(w)
  const thorn = roseThorn(w)
  for (const finish of w.after) finish()
  const friend = person(w, 656, 869, 1.91, 0, 'lift', 2)
  const flower = person(w, 674, 876, 1.91, 0, 'reach', 0)
  const hat = person(w, 651, 842, 2.1, 0.84, 'lift', 0)
  friend.actor.id = 514
  flower.actor.id = 515
  hat.actor.id = 615
  shellFlower(w, flower)
  shellFriend(w, friend, flower.actor)
  lawnStrawHat(w, hat)
  w.scene.updateMatrixWorld()
  const sources = voices(w)
  for (const a of w.cast) {
    const s = sources.find((s) => s.actor === a)
    assert.equal(s.bone, a.b[a.body.face.slot])
    assert.deepEqual(s.cue, [a.body.face.breathPeriod, a.body.face.breathAt - 0.29])
  }
  function inspect(o) {
    const mesh = surface(o, o.actor?.b)
    const hits = partition(mesh)
    mesh.skin()
    return { mesh, hits }
  }
  const rind = inspect(rose)
  for (const prop of [rose, glass, tube, thorn]) {
    const mesh = prop === rose ? rind.mesh : inspect(prop).mesh
    let low = Infinity
    for (const p of mesh.points) low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
    assert(low >= 0 && (prop !== rose || low <= 0.006), prop.name + ' gap ' + low)
  }
  const [a, b, c, bud, twig] = [friend, flower, hat, flower.children[0], hat.children[0]].map(inspect)
  const parts = [a, b, c, bud, twig]
  const eye = new T.Vector3(-22.4, 3.7, 39.04)
  const arm = flower.actor.body.arms[1]
  const line = new T.Line3(),
    q = new T.Vector3()
  let nearest = Infinity,
    shoulder = 0,
    fingers = 0
  for (let i = 0; i <= 68; i++) {
    const t = i * 0.55
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    // At full extension the upper arm used to turn into the chest.
    const actor = flower.actor
    line.start.fromArray(arm.shoulder).applyMatrix4(actor.b[arm.id])
    line.end.fromArray(arm.elbow).applyMatrix4(actor.b[arm.id])
    for (const ball of actor.shell) {
      line.closestPointToPoint(ball.local, true, q)
      if (q.distanceTo(line.start) > 0.00001)
        assert(q.distanceTo(ball.local) >= ball.radius + 0.04, 'elbow at ' + t)
    }
    for (const { mesh } of parts) mesh.skin()
    for (const [index, left] of parts.entries()) {
      for (const right of [rind, ...parts.slice(index + 1)]) {
        const hit = left.hits(right.mesh)
        if (hit) assert.fail(hit.a + ' and ' + hit.b + ' at ' + t + ' ' + hit.point.toArray())
      }
    }
    if (i % 8 === 0) {
      if (i === 0) assert(gap(bud.mesh, null, b.mesh) < 0.005)
      if (i === 0) assert(gap(twig.mesh, null, c.mesh) < 0.006)
      nearest = Math.min(nearest, gap(twig.mesh, null, rind.mesh))
      shoulder = Math.max(shoulder, gap(a.mesh, friend.actor.body.arms[1].id + 2, b.mesh))
      fingers = Math.max(
        fingers,
        Math.min(...flower.actor.body.arms.map((arm) => gap(b.mesh, arm.id + 2, rind.mesh)))
      )
    }
  }
  console.log(cpu ? 'lite' : 'full', { nearest, shoulder, fingers })
  assert(nearest > 0.035 && shoulder < 0.02 && fingers < 0.02)
}
