// The bank, open lamp and soldiers in isolation. --mesh adds skinned
// triangle checks against the props and the wearer's own forearms.
import assert from 'node:assert/strict'
import { Box3, Vector3, Scene, PlaneGeometry, DoubleSide, MeshBasicMaterial, Raycaster } from 'three'
import { lanternCourt } from '../src/world/lanternCourt.js'
import { limbs } from '../src/world/clearance.js'
import { height } from '../src/world/map.js'
import { detail } from '../src/forms.js'
import { surface, partition } from './mesh-contact.mjs'

const mesh = process.argv.includes('--mesh')
const ground = new PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const g = ground.attributes.position
for (let k = 0; k < g.count; k++) g.setY(k, height(g.getX(k), g.getZ(k)))
const paint = new MeshBasicMaterial({ side: DoubleSide })
const down = new Vector3(0, -1, 0)
const p = new Vector3(),
  q = new Vector3()

function obstructed(actors, props, w) {
  const scenery = props.map((o) => {
    const s = surface(o)
    s.skin()
    return { o, test: partition(s) }
  })
  const contacts = new Set()
  const failures = new Set()
  for (const [i, a] of actors.entries()) {
    const { o, b } = a
    // Ignore the thin sole-to-floor contact. Keep the top and sides of
    // the foot, including the seated man's toes at the right jamb.
    const main = surface(o, b, (p, q, r) => Math.max(p.y, q.y, r.y) > 0.021)
    main.skin()
    const hats = o.children.map((c) => surface(c))
    const hands = { tris: main.tris.filter((t) => [14, 15, 17, 18, 25, 26].includes(t.bone)), skin() {} }
    const check = partition(hands)
    // Partition the scenery once. Passing through a single triangle
    // leaf avoids building a new tree for every portrait and pose.
    const leaf = { tree: { bounds: new Box3(), items: [] } }
    for (const t of [0, 1.633 + ((i * 11) % 18) * 1.602]) {
      for (const f of w.animate) f(t)
      o.updateMatrixWorld(true)
      for (const s of [main, ...hats]) {
        s.skin()
        if (s === main) hands.skin()
        for (const item of s.tris) {
          const { tri, bone } = item
          const { a, b, c } = tri
          leaf.tree.bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
          leaf.tree.items[0] = item
          if (s === main && (bone <= 12 || (bone >= 19 && bone <= 24))) {
            const self = check(leaf)
            if (self) failures.add('self ' + self.a + ' vs ' + self.b)
          }
          for (const { o: prop, test } of scenery) {
            const hit = test(leaf)
            if (!hit) continue
            if (i === 3 && prop.name === 'Плавники и щит' && (bone === 1 || bone === 2)) contacts.add(t)
            else failures.add(hit.b + ' vs ' + hit.a)
          }
        }
      }
    }
  }
  assert.deepEqual([...failures], [])
  assert.equal(contacts.size, 2)
}

for (const cpu of [true, false]) {
  detail(cpu)
  const heard = [],
    blocks = []
  const w = {
    scene: new Scene(),
    ground,
    cpu,
    paints: [paint, paint, paint],
    flesh: paint,
    animate: [],
    block: (...args) => blocks.push(args),
    pitSound: (...args) => heard.push(args),
  }
  lanternCourt(w)
  const actors = w.scene.children.filter((o) => o.actor).map((o) => o.actor)
  const props = w.scene.children.filter((o) => !o.actor)
  assert.equal(actors.length, 18)
  assert.equal(w.cast, undefined)
  assert.equal(blocks.length, 20)
  w.scene.updateMatrixWorld(true)
  for (const { o } of actors) {
    const origin =
      o.actor.pose === 'kneel'
        ? p.fromArray(o.actor.body.legs[0].knee).applyMatrix4(o.matrixWorld)
        : p.copy(o.position)
    origin.y = o.position.y + 0.113
    const floor = new Raycaster(origin, down, 0, 0.152).intersectObjects(props, false)[0]
    assert(
      floor && Math.abs(floor.point.y - o.position.y) < 0.021,
      o.name + ' support ' + floor?.point.y + ' vs ' + o.position.y
    )
  }
  const step = (t) => {
    w.animate.forEach((f) => f(t))
    w.scene.updateMatrixWorld(true)
  }
  const snapshot = () => actors.flatMap((a) => a.b.flatMap((m) => m.toArray()))
  step(0)
  const start = snapshot()
  for (let tick = 0; tick <= 31 * 20; tick++) {
    step(tick / 20)
    if (tick % 4) continue
    for (const a of actors) {
      limbs(a)
      const { o, b, body } = a
      a.cells = [...a.outline]
      for (const [y, r, bone] of [
        [0.041, 0.128, 1],
        [0.29, 0.138, 2],
        [0.46, 0.153, 2],
        [0.744, 0.134, 3],
      ])
        a.cells.push({
          centre: new Vector3(
            ...(bone === 3
              ? body.face.origin
              : [body.hips, body.pelvis + y * Math.cos(body.theta), y * Math.sin(body.theta)])
          )
            .applyMatrix4(b[bone])
            .applyMatrix4(o.matrixWorld),
          radius: r,
        })
      for (const { id, shoulder, elbow, wrist } of body.arms) {
        for (const [j, s, e] of [
          [id, shoulder, elbow],
          [id + 1, elbow, wrist],
        ]) {
          const dist = p.fromArray(s).distanceTo(q.fromArray(e))
          const reach = p.applyMatrix4(b[j]).distanceTo(q.applyMatrix4(b[j]))
          assert(Math.abs(reach - dist) < 0.004, o.name + ' stretched arm ' + j)
        }
      }
    }
    for (const [i, a] of actors.entries())
      for (const [j, b] of actors.entries()) {
        if (j <= i || a.o.position.distanceToSquared(b.o.position) > 4) continue
        for (const one of a.cells)
          for (const two of b.cells) {
            const gap = one.centre.distanceTo(two.centre) - one.radius - two.radius
            if (gap < -0.006) assert.fail(a.o.name + ' vs ' + b.o.name + ' at ' + tick / 20)
          }
      }
  }
  assert.deepEqual(snapshot(), start)
  assert.equal(heard.length, 19)
  for (const [x, z, , y] of heard) assert([x, y, z].every(Number.isFinite))
  w.motion = 'still'
  step(31.09)
  assert.deepEqual(snapshot(), start)
  step(36.31)
  assert.deepEqual(snapshot(), start)
  assert.equal(heard.length, 19)
  w.motion = 'near'
  if (mesh) obstructed(actors, props, w)
  console.log(
    cpu ? 'lite' : 'full',
    actors.length,
    'figures,',
    heard.length,
    'cues, support, cycle and still',
    mesh ? 'with mesh checks' : ''
  )
}
paint.dispose()
