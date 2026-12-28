// The faces at the openings, the group behind the rind and both held stems.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { shellLean } from '../src/world/shellLean.js'
import { shellUpturned } from '../src/world/shellUpturned.js'
import { shellLegs } from '../src/world/shellLegs.js'
import { shellTube } from '../src/world/shellTube.js'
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
  const lean = shellLean(w, person(w, 607, 938, 1.81, -1.14, 'kneel', 0), rose)
  const inside = shellUpturned(w, person(w, 617, 942, 1.81, -0.51, 'sit', 1))
  const face = shellTube(w, person(w, 627, 938, 1.81, 0.12, 'kneel', 2))
  const legs = shellLegs(w, person(w, 637, 942, 1.81, 0.75, 'sit', 0))
  const lining = w.scene.getObjectByName('Внутренний гребень розовой скорлупы')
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
  const crest = inspect(lining)
  const spike = inspect(thorn)
  const cylinder = inspect(tube)
  assert(rind.hits(spike.mesh), 'thorn missing its root')
  assert(rind.hits(cylinder.mesh), 'tube detached from the opening')
  const scenery = [rind, crest, inspect(glass), cylinder, spike]
  for (const { mesh } of scenery) {
    let low = Infinity
    for (const p of mesh.points) low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
    assert(low >= 0 && (mesh !== rind.mesh || low <= 0.006), 'ground gap ' + low)
  }
  const [a, b, c, bud, twig] = [friend, flower, hat, flower.children[0], hat.children[0]].map(inspect)
  const [outside, seated, window] = [lean, inside, face].map(inspect)
  const folded = inspect(legs)
  const parts = [outside, seated, window, folded, a, b, c, bud, twig]
  // Use the skinned points from the same mesh on both sides of the
  // shoulder. A bent arm can fold across the ribs inside its capsule.
  const shoulderChecks = [outside, seated, window, folded, a, b, c].map(({ mesh }) => {
    function region(bones) {
      const patch = { tris: mesh.tris.filter((t) => bones.includes(t.bone)), skin() {} }
      const hit = partition(patch, true)
      return { patch, hit }
    }
    const trunk = region([1, 2])
    const arms = region([13, 14, 15, 16, 17, 18, 25, 26])
    return () => {
      trunk.patch.skin()
      arms.patch.skin()
      return trunk.hit(arms.patch)
    }
  })
  const eye = new T.Vector3(-22.4, 3.7, 39.04)
  const line = new T.Line3(),
    q = new T.Vector3()
  let nearest = Infinity,
    shoulder = 0,
    fingers = 0
  let brace = 0,
    palm = 0,
    hip = 0
  for (let i = 0; i <= 68; i++) {
    if (i === 32) eye.set(-22.86, 3.71, 43.87)
    if (i === 49) eye.set(-23.9, 1.71, 43.73)
    const t = i * 0.55
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    // A palm can be clear of the fruit while the upper arm cuts into
    // the chest. As in contacts.mjs, exempt only the shoulder socket.
    for (const actor of w.cast) {
      for (const arm of actor.body.arms) {
        line.start.fromArray(arm.shoulder).applyMatrix4(actor.b[arm.id])
        line.end.fromArray(arm.elbow).applyMatrix4(actor.b[arm.id])
        for (const ball of actor.shell) {
          line.closestPointToPoint(ball.local, true, q)
          if (q.distanceTo(line.start) > 0.00001)
            assert(q.distanceTo(ball.local) >= ball.radius + 0.04, actor.o.name + ' elbow at ' + t)
        }
      }
    }
    for (const { mesh } of parts) mesh.skin()
    for (const check of shoulderChecks) {
      const hit = check()
      if (hit) assert.fail(hit.a + ' folds across ' + hit.b + ' at ' + t)
    }
    for (const [index, left] of parts.entries()) {
      for (const right of [...scenery, ...parts.slice(index + 1)]) {
        const hit = left.hits(right.mesh)
        if (hit) assert.fail(hit.a + ' and ' + hit.b + ' at ' + t + ' ' + hit.point.toArray())
      }
    }
    if (i % 8 === 0) {
      if (i === 0) assert(gap(bud.mesh, null, b.mesh) < 0.005)
      if (i === 0) assert(gap(twig.mesh, null, c.mesh) < 0.006)
      // The knees and toes carry the weight on the sloping grass.
      for (const { thigh } of legs.actor.body.legs) {
        let knee = Infinity,
          toe = Infinity
        for (const { bone, tri } of folded.mesh.tris) {
          if (bone < thigh || bone > thigh + 2) continue
          for (const p of [tri.a, tri.b, tri.c]) {
            const d = p.y - terrainY(w.ground, p.x, p.z)
            if (bone === thigh + 2) toe = Math.min(toe, d)
            else knee = Math.min(knee, d)
          }
        }
        assert(knee > 0 && knee < 0.005 && toe > 0 && toe < 0.005, 'knee ' + knee + ', toes ' + toe)
      }
      brace = Math.max(brace, gap(folded.mesh, legs.actor.body.arms[0].id + 2, rind.mesh))
      palm = Math.max(palm, gap(outside.mesh, 15, rind.mesh))
      hip = Math.max(hip, gap(seated.mesh, 1, crest.mesh))
      nearest = Math.min(nearest, gap(twig.mesh, null, rind.mesh))
      shoulder = Math.max(shoulder, gap(a.mesh, friend.actor.body.arms[1].id + 2, b.mesh))
      fingers = Math.max(
        fingers,
        Math.min(...flower.actor.body.arms.map((arm) => gap(b.mesh, arm.id + 2, rind.mesh)))
      )
    }
  }
  console.log(cpu ? 'lite' : 'full', { nearest, shoulder, fingers, palm, hip, brace })
  assert(brace < 0.013 && palm < 0.013 && hip < 0.015)
  assert(nearest > 0.035 && shoulder < 0.02 && fingers < 0.02)
}
