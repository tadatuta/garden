// Exercise only the named groups. No WebGL, landscape, navigation or geometry cache.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { voices, locate, bearing } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { garden } from '../src/world/garden.js'
import { carousel } from '../src/world/carousel.js'
import { fruits } from '../src/world/fruits.js'
import { perform } from '../src/world/rig.js'
import { conversations } from '../src/world/acting.js'
import { birds } from '../src/cove/birds.js'
import { figures } from '../src/cove/figures.js'
import { shallows } from '../src/cove/shallows.js'
import { point } from '../src/cove/studio.js'
import { transplant } from '../src/world/art.js'

function bay(w) {
  w.banks = { glass: new T.Group(), fruit: new T.Group() }
  w.scene.add(w.banks.glass, w.banks.fruit)
  w.banks.glass.scale.setScalar(3.61)
  w.banks.fruit.scale.setScalar(4.15)
  transplant(
    w,
    (site) => {
      site.rookery = new T.Group()
      site.scene.add(site.rookery)
      birds(site)
      figures(site)
      shallows(site)
    },
    573,
    656,
    1.33,
    0,
    -32
  )
}
function audit(build, motion = 'near') {
  const w = {
    cpu: true,
    height,
    motion,
    uniforms: {},
    // Roots need a walking surface even when testing the orchard in isolation.
    ground: new T.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
    scene: new T.Scene(),
    cast: [],
    animate: [],
    after: [],
    blocks: [],
    mounts: [],
    paints: [],
    r: randomSeed(7934),
    block() {},
    covePaint: new T.ShaderMaterial(),
  }
  build(w)
  for (const finish of w.after) finish()
  w.scene.updateMatrixWorld()
  conversations(w)
  const camera = new T.PerspectiveCamera()
  const sources = voices(w).filter((s) => s.object)
  const mapped = new Map(sources.map((s) => [s.object, s]))
  assert.equal(mapped.size, sources.length, 'duplicate voice')
  for (const actor of w.cast) {
    const source = mapped.get(actor.o)
    assert.equal(source?.actor?.id, actor.id, actor.o.name)
    const face = actor.body?.face ?? actor.face
    if (face) assert.equal(source.bone, actor.b[face.slot], actor.o.name)
  }
  const tested = new Set(),
    moving = [],
    objects = []
  w.scene.traverse((o) => {
    objects.push(o)
    if (o.geometry && !tested.has(o.geometry)) {
      tested.add(o.geometry)
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name)
    }
    if (o.userData.coveVoice) {
      assert.deepEqual(mapped.get(o)?.point.toArray(), o.userData.coveVoice, o.name)
    }
    if (
      o.userData.wing ||
      /^(Хвост|Крыло|Рыжая птица|Вишня на удочке|Голова совы|Белая цапля|Сова · лицевой|Ягода на)/.test(
        o.name
      )
    ) {
      // A flexible tail deforms in the mount's frame. A perched bird
      // rotates its head while its feet keep the object transform fixed.
      const positions = o.geometry?.attributes.position
      const flexible = positions?.usage === T.DynamicDrawUsage
      moving.push({
        o,
        angle: 0,
        rest: o.quaternion.clone(),
        vertices: flexible ? positions.array.slice() : null,
        displacement: 0,
      })
    }
  })
  const find = (name) => w.scene.getObjectByName(name)
  const stem = find('Ягода на тонком стебле')
  const supports = []
  if (build === bay) {
    const drake = find('Селезень · плавучее крыло')
    const feet = find('Зимородок · опора')
    assert.equal(feet.parent, drake)
    supports.push([feet, drake, point(256, 930, 7.04).sub(point(396, 1115, 7.17))])
    assert.equal(sources.filter((s) => s.object.userData.coveVoice).length, 12)
    assert.equal(w.cast.filter((a) => a.covePortrait).length, 36)
    assert.equal(mapped.get(find('Синее животное в прозрачном шаре'))?.name, 'creak')
    const finch = find('Щегол · грудка и хвост')
    const wing = finch.children.find((o) => o.userData.wing === 1)
    for (const [name, parent] of [
      ['На спине селезня · дальняя фигура', drake],
      ['На спине селезня · ближняя фигура', drake],
      ['Слушатель на крыле щегла', wing],
    ]) {
      const sitter = find(name)
      assert.equal(sitter.parent, parent, name)
      const head = find(name + ' · голова')
      assert.equal(head.parent, sitter, name)
      const source = mapped.get(head)
      assert.ok(source.event && source.cue[0] > 0 && source.cue[0] <= 18, name)
      assert.equal(source.bone, source.actor.b[source.actor.face.slot], name)
      assert.ok(head.position.length() < 1.2, name + ' head outside the trunk frame')
      supports.push([sitter, parent, sitter.position.clone()])
    }
    const listeners = w.cast.filter((a) => a.listen)
    assert.equal(listeners.length, 16)
    for (const { listen } of listeners) assert.ok(mapped.get(listen.bird)?.cue)
    const calls = sources.filter((s) => s.object.userData.coveVoiceCue)
    assert.equal(calls.length, 12)
    for (const call of calls) {
      assert.equal(call.event, true)
      assert.equal(call.second, undefined)
      assert.deepEqual(call.cue, call.object.userData.coveVoiceCue)
      assert.ok(call.cue[1] > 0 && call.cue[1] < call.cue[0])
    }
    assert.equal(stem.parent.name, 'Щегол · алая маска')
    assert.equal(find('Белая цапля у розового плода').parent.name, 'Розовый плод и белая цапля')
  }
  if (build === carousel) {
    assert.equal(w.mounts.length, 55)
    assert.equal(objects.filter((o) => o.name === 'Хвост летучей рыбы').length, 6)
  }
  const location = new T.Vector3(),
    start = new Map(),
    changed = new Set()
  const lids = objects.filter((o) => o.name === 'Веко совы')
  let blink = false,
    staggered = false
  const gifts = objects.filter((o) => o.name === 'Дары всадников')
  const offsets = new Map()
  for (let frame = 0; frame <= (build === bay ? 540 : 180); frame++) {
    const t = frame / 15
    for (const animate of w.animate) animate(t, camera.position)
    w.scene.updateMatrixWorld()
    perform(w, t, camera.position)
    w.scene.updateMatrixWorld()
    for (const s of sources) {
      locate(s, location)
      assert.ok(location.toArray().every(Number.isFinite), s.object.name)
      if (!frame) {
        start.set(s, location.clone())
        assert.ok(cuts[s.name] && (!s.second || cuts[s.second]), s.name)
        assert.ok(bearing(camera, new T.Vector3(s.range + 1, 0, 0), s.range).gain === 0)
      } else if (start.get(s).distanceTo(location) > 0.0001) changed.add(s)
    }
    for (const sample of moving) {
      const { o, vertices } = sample
      if (vertices) {
        const points = o.geometry.attributes.position.array
        if (!frame) vertices.set(points)
        for (let i = 0; i < points.length; i++)
          sample.displacement = Math.max(sample.displacement, Math.abs(vertices[i] - points[i]))
      }
      const turn = o.actor?.beast?.voiceJoint
      const rotation =
        turn == null ? o.quaternion : new T.Quaternion().setFromRotationMatrix(o.actor.b[turn])
      if (!frame) sample.rest.copy(rotation)
      sample.angle = Math.max(sample.angle, sample.rest.angleTo(rotation))
    }
    if (lids.length === 2 && Math.abs(lids[0].scale.y - lids[1].scale.y) > 0.15) staggered = true
    if (lids.length && lids.every((o) => o.visible && o.scale.y > 0.92)) blink = true
    for (const [part, parent, offset] of supports) {
      const actual = part.getWorldPosition(location)
      assert.ok(actual.distanceTo(parent.localToWorld(offset.clone())) < 1e-6, part.name)
    }
    if (stem) {
      const expected = point(1255, 704, 9.19)
        .sub(point(1100, 724, 9.23))
        .applyMatrix4(stem.parent.matrixWorld)
      assert.ok(stem.getWorldPosition(location).distanceTo(expected) < 1e-6)
    }
    for (const gift of gifts) {
      const rider = gift.parent.children[1]
      const { face } = rider.actor.body
      const offset = location
        .set(0, face.h * 0.96, 0)
        .applyMatrix4(face.frame)
        .applyMatrix4(rider.actor.b[face.slot])
        .applyMatrix4(rider.matrix)
        .sub(gift.position)
      if (!frame) offsets.set(gift, offset.clone())
      assert.ok(offset.distanceTo(offsets.get(gift)) < 1e-6)
    }
  }
  for (const { o, angle, displacement } of moving) assert.ok(angle > 0.02 || displacement > 0.02, o.name)
  if (build === bay) assert.ok(lids.length === 2 && blink && staggered)
  for (const s of sources) if (!s.object.isInstancedMesh) assert.ok(changed.has(s), s.object.name)
  console.log(build.name, motion, {
    actors: w.cast.length,
    voices: sources.length,
    movingSources: changed.size,
    movingParts: moving.length,
    gifts: gifts.length,
  })
}
detail(true)
const areas = { carousel, fruits, garden, bay }
for (const area of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(areas))
  if (area === 'bay') {
    for (const mode of ['near', 'posed', 'roam']) audit(bay, mode)
  } else audit(areas[area])
